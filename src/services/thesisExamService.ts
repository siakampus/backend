import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

async function requestExam(
  thesisId: number,
  userId: number,
  notes?: string,
) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    include: { examRequest: true },
  });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'APPROVED') {
    throw new AppError(
      'Thesis must be APPROVED before requesting exam',
      400,
    );
  }
  if (thesis.examRequest) {
    throw new AppError('Exam request already exists', 409);
  }

  const confirmedCount = await prisma.guidanceLog.count({
    where: { thesisId, status: 'CONFIRMED', recordStatus: 'active' },
  });
  if (confirmedCount < 8) {
    throw new AppError(
      `Minimum 8 confirmed guidance sessions required (current: ${confirmedCount})`,
      400,
    );
  }

  return prisma.thesisExamRequest.create({
    data: {
      thesisId,
      notes: notes || null,
      status: 'PENDING',
      createdBy: userId,
      updatedBy: userId,
      recordStatus: 'active',
    },
  });
}

async function getExamRequest(thesisId: number) {
  return prisma.thesisExamRequest.findUnique({
    where: { thesisId },
    include: {
      examInfo: {
        include: {
          examiners: {
            include: {
              lecturer: {
                select: { id: true, fullName: true, nip: true },
              },
            },
            orderBy: { role: 'asc' },
          },
        },
      },
      thesis: {
        select: { id: true, title: true, status: true },
      },
    },
  });
}

async function approveExamRequest(thesisId: number, adminId: number) {
  const request = await prisma.thesisExamRequest.findUnique({
    where: { thesisId },
  });
  if (!request) throw new AppError('Exam request not found', 404);
  if (request.status !== 'PENDING') {
    throw new AppError('Can only approve PENDING requests', 400);
  }

  return prisma.thesisExamRequest.update({
    where: { thesisId },
    data: { status: 'APPROVED', updatedBy: adminId },
  });
}

async function rejectExamRequest(
  thesisId: number,
  adminId: number,
  reason?: string,
) {
  const request = await prisma.thesisExamRequest.findUnique({
    where: { thesisId },
  });
  if (!request) throw new AppError('Exam request not found', 404);
  if (request.status !== 'PENDING') {
    throw new AppError('Can only reject PENDING requests', 400);
  }

  return prisma.thesisExamRequest.update({
    where: { thesisId },
    data: {
      status: 'REJECTED',
      rejectionReason: reason || null,
      updatedBy: adminId,
    },
  });
}

async function scheduleExam(
  thesisId: number,
  data: {
    examDate: string;
    examTime: string;
    room?: string;
    examiners?: { lecturerId: number; role: string }[];
  },
  adminId: number,
) {
  const request = await prisma.thesisExamRequest.findUnique({
    where: { thesisId },
    include: { examInfo: true },
  });
  if (!request) throw new AppError('Exam request not found', 404);
  if (request.status !== 'APPROVED' && request.status !== 'SCHEDULED') {
    throw new AppError('Exam request must be APPROVED first', 400);
  }

  const examInfo = request.examInfo
    ? await prisma.thesisExamInfo.update({
        where: { id: request.examInfo.id },
        data: {
          examDate: new Date(data.examDate),
          examTime: data.examTime,
          room: data.room || null,
          updatedBy: adminId,
        },
      })
    : await prisma.thesisExamInfo.create({
        data: {
          examRequestId: request.id,
          examDate: new Date(data.examDate),
          examTime: data.examTime,
          room: data.room || null,
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
        },
      });

  if (data.examiners && data.examiners.length > 0) {
    await prisma.thesisExaminer.deleteMany({
      where: { examInfoId: examInfo.id },
    });

    await prisma.thesisExaminer.createMany({
      data: data.examiners.map((e) => ({
        examInfoId: examInfo.id,
        lecturerId: e.lecturerId,
        role: e.role,
      })),
    });
  }

  await prisma.thesisExamRequest.update({
    where: { thesisId },
    data: { status: 'SCHEDULED', updatedBy: adminId },
  });

  return prisma.thesisExamInfo.findUnique({
    where: { id: examInfo.id },
    include: {
      examiners: {
        include: {
          lecturer: { select: { id: true, fullName: true, nip: true } },
        },
      },
    },
  });
}

async function getExamInfo(thesisId: number) {
  const request = await prisma.thesisExamRequest.findUnique({
    where: { thesisId },
    include: {
      examInfo: {
        include: {
          examiners: {
            include: {
              lecturer: {
                select: {
                  id: true,
                  fullName: true,
                  nip: true,
                  faculty: true,
                },
              },
            },
            orderBy: { role: 'asc' },
          },
        },
      },
    },
  });
  return request?.examInfo || null;
}

async function setExamResult(
  thesisId: number,
  data: {
    result: string;
    grade?: string;
    score?: number;
    revisionNotes?: string;
    revisionDeadline?: string;
  },
  adminId: number,
) {
  const request = await prisma.thesisExamRequest.findUnique({
    where: { thesisId },
    include: { examInfo: true },
  });
  if (!request || !request.examInfo) {
    throw new AppError('Exam info not found — schedule exam first', 404);
  }

  const validResults = ['LULUS', 'LULUS_REVISI', 'TIDAK_LULUS'];
  if (!validResults.includes(data.result)) {
    throw new AppError(
      `Result must be one of: ${validResults.join(', ')}`,
      400,
    );
  }

  const updated = await prisma.thesisExamInfo.update({
    where: { id: request.examInfo.id },
    data: {
      result: data.result,
      grade: data.grade || null,
      score: data.score ?? null,
      revisionNotes: data.revisionNotes || null,
      revisionDeadline: data.revisionDeadline
        ? new Date(data.revisionDeadline)
        : null,
      updatedBy: adminId,
    },
  });

  await prisma.thesisExamRequest.update({
    where: { thesisId },
    data: { status: 'COMPLETED', updatedBy: adminId },
  });

  if (data.result === 'LULUS') {
    await prisma.thesis.update({
      where: { id: thesisId },
      data: { status: 'COMPLETED', updatedBy: adminId },
    });
  }

  return updated;
}

export default {
  requestExam,
  getExamRequest,
  approveExamRequest,
  rejectExamRequest,
  scheduleExam,
  getExamInfo,
  setExamResult,
};
