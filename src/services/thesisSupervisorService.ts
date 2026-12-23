import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

async function assignSupervisor(
  thesisId: number,
  lecturerId: number,
  role: string,
) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);

  const lecturer = await prisma.lecturer.findUnique({
    where: { id: lecturerId },
  });
  if (!lecturer) throw new AppError('Lecturer not found', 404);

  if (!['PEMBIMBING_1', 'PEMBIMBING_2'].includes(role)) {
    throw new AppError('Role must be PEMBIMBING_1 or PEMBIMBING_2', 400);
  }

  const existing = await prisma.thesisSupervisor.findFirst({
    where: { thesisId, role, status: 'ACTIVE' },
  });
  if (existing) {
    throw new AppError(
      `${role} is already assigned. Use replace instead.`,
      409,
    );
  }

  return prisma.thesisSupervisor.create({
    data: { thesisId, lecturerId, role, status: 'ACTIVE' },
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
  });
}

async function getSupervisors(thesisId: number) {
  return prisma.thesisSupervisor.findMany({
    where: { thesisId, status: 'ACTIVE' },
    include: {
      lecturer: {
        select: {
          id: true,
          fullName: true,
          nip: true,
          faculty: true,
          phoneNumber: true,
          academics: true,
        },
      },
    },
    orderBy: { role: 'asc' },
  });
}

async function replaceSupervisor(
  supervisorId: number,
  newLecturerId: number,
) {
  const existing = await prisma.thesisSupervisor.findUnique({
    where: { id: supervisorId },
  });
  if (!existing) throw new AppError('Supervisor assignment not found', 404);

  const newLecturer = await prisma.lecturer.findUnique({
    where: { id: newLecturerId },
  });
  if (!newLecturer) throw new AppError('New lecturer not found', 404);

  await prisma.thesisSupervisor.update({
    where: { id: supervisorId },
    data: { status: 'REPLACED' },
  });

  return prisma.thesisSupervisor.create({
    data: {
      thesisId: existing.thesisId,
      lecturerId: newLecturerId,
      role: existing.role,
      status: 'ACTIVE',
    },
    include: {
      lecturer: {
        select: { id: true, fullName: true, nip: true, faculty: true },
      },
    },
  });
}

async function getMyStudents(lecturerUserId: number) {
  const lecturer = await prisma.lecturer.findFirst({
    where: { userId: lecturerUserId, recordStatus: 'active' },
    select: { id: true },
  });
  if (!lecturer) throw new AppError('Lecturer record not found', 404);

  const supervisions = await prisma.thesisSupervisor.findMany({
    where: { lecturerId: lecturer.id, status: 'ACTIVE' },
    include: {
      thesis: {
        include: {
          student: {
            select: {
              id: true,
              studentDataId: true,
              user: { select: { id: true, email: true } },
            },
          },
          _count: {
            select: {
              guidanceLogs: {
                where: { recordStatus: 'active', status: 'CONFIRMED' },
              },
            },
          },
        },
      },
    },
    orderBy: { assignedAt: 'desc' },
  });

  return supervisions;
}

export default {
  assignSupervisor,
  getSupervisors,
  replaceSupervisor,
  getMyStudents,
};
