import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

async function createLog(
  thesisId: number,
  data: {
    supervisorId: number;
    date: string;
    topic: string;
    notes: string;
    studentNotes?: string;
    progress?: string;
    fileUrl?: string;
  },
  userId: number,
) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);

  const supervisor = await prisma.thesisSupervisor.findFirst({
    where: { id: data.supervisorId, thesisId, status: 'ACTIVE' },
  });
  if (!supervisor)
    throw new AppError('Supervisor not found for this thesis', 404);

  return prisma.guidanceLog.create({
    data: {
      thesisId,
      supervisorId: data.supervisorId,
      date: new Date(data.date),
      topic: data.topic,
      notes: data.notes,
      studentNotes: data.studentNotes || null,
      progress: data.progress || null,
      fileUrl: data.fileUrl || null,
      status: 'DRAFT',
      createdBy: userId,
      updatedBy: userId,
      recordStatus: 'active',
    },
    include: {
      supervisor: {
        include: {
          lecturer: { select: { id: true, fullName: true } },
        },
      },
    },
  });
}

async function getLogs(thesisId: number) {
  return prisma.guidanceLog.findMany({
    where: { thesisId, recordStatus: 'active' },
    include: {
      supervisor: {
        include: {
          lecturer: { select: { id: true, fullName: true } },
        },
      },
    },
    orderBy: { date: 'desc' },
  });
}

async function updateLog(
  logId: number,
  data: {
    topic?: string;
    notes?: string;
    studentNotes?: string;
    progress?: string;
    fileUrl?: string;
  },
  userId: number,
) {
  const log = await prisma.guidanceLog.findUnique({ where: { id: logId } });
  if (!log) throw new AppError('Guidance log not found', 404);
  if (log.status === 'CONFIRMED') {
    throw new AppError('Cannot edit a confirmed guidance log', 400);
  }

  return prisma.guidanceLog.update({
    where: { id: logId },
    data: { ...data, updatedBy: userId },
    include: {
      supervisor: {
        include: {
          lecturer: { select: { id: true, fullName: true } },
        },
      },
    },
  });
}

async function confirmLog(logId: number, userId: number) {
  const log = await prisma.guidanceLog.findUnique({ where: { id: logId } });
  if (!log) throw new AppError('Guidance log not found', 404);
  if (log.status === 'CONFIRMED') {
    throw new AppError('Already confirmed', 400);
  }

  return prisma.guidanceLog.update({
    where: { id: logId },
    data: { status: 'CONFIRMED', updatedBy: userId },
  });
}

async function getConfirmedCount(thesisId: number) {
  return prisma.guidanceLog.count({
    where: { thesisId, status: 'CONFIRMED', recordStatus: 'active' },
  });
}

export default { createLog, getLogs, updateLog, confirmLog, getConfirmedCount };
