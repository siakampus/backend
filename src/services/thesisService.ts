import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

async function resolveStudent(userId: number) {
  const student = await prisma.student.findFirst({
    where: { creator: { id: userId }, recordStatus: 'active' },
    select: { id: true },
  });
  if (!student) throw new AppError('Student record not found', 404);
  return student;
}

async function createThesis(
  userId: number,
  data: {
    title: string;
    topic?: string;
    abstract?: string;
    notes?: string;
    supervisor1Id?: number | null;
    supervisor2Id?: number | null;
  },
) {
  const student = await resolveStudent(userId);

  if (
    data.supervisor1Id &&
    data.supervisor2Id &&
    Number(data.supervisor1Id) === Number(data.supervisor2Id)
  ) {
    throw new AppError(
      'Dosen Pembimbing 1 dan 2 tidak boleh orang yang sama',
      400,
    );
  }

  const thesis = await prisma.thesis.create({
    data: {
      studentId: student.id,
      title: data.title,
      topic: data.topic || null,
      abstract: data.abstract || null,
      notes: data.notes || null,
      status: 'DRAFT',
      createdBy: userId,
      updatedBy: userId,
      recordStatus: 'active',
    },
    include: {
      student: { select: { id: true, studentDataId: true } },
    },
  });

  if (data.supervisor1Id) {
    const s1Id = Number(data.supervisor1Id);
    const lecturer = await prisma.lecturer.findUnique({ where: { id: s1Id } });
    if (lecturer) {
      await prisma.thesisSupervisor.create({
        data: {
          thesisId: thesis.id,
          lecturerId: s1Id,
          role: 'PEMBIMBING_1',
          status: 'ACTIVE',
        },
      });
    }
  }

  if (data.supervisor2Id) {
    const s2Id = Number(data.supervisor2Id);
    const lecturer = await prisma.lecturer.findUnique({ where: { id: s2Id } });
    if (lecturer) {
      await prisma.thesisSupervisor.create({
        data: {
          thesisId: thesis.id,
          lecturerId: s2Id,
          role: 'PEMBIMBING_2',
          status: 'ACTIVE',
        },
      });
    }
  }

  return getThesisById(thesis.id);
}

async function getMyTheses(userId: number) {
  const student = await resolveStudent(userId);
  return prisma.thesis.findMany({
    where: { studentId: student.id, recordStatus: 'active' },
    orderBy: { createdAt: 'desc' },
    include: {
      supervisors: {
        where: { status: 'ACTIVE' },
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
      },
      examRequest: {
        include: {
          examInfo: {
            include: {
              examiners: {
                include: {
                  lecturer: {
                    select: { id: true, fullName: true, nip: true },
                  },
                },
              },
            },
          },
        },
      },
      guidanceLogs: {
        where: { recordStatus: 'active' },
        orderBy: { date: 'desc' },
        take: 5,
        include: {
          supervisor: {
            include: {
              lecturer: { select: { id: true, fullName: true } },
            },
          },
        },
      },
    },
  });
}

async function getMyThesis(userId: number, thesisId?: number) {
  const student = await resolveStudent(userId);
  const where: any = { studentId: student.id, recordStatus: 'active' };
  if (thesisId) {
    where.id = thesisId;
  }
  return prisma.thesis.findFirst({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      supervisors: {
        where: { status: 'ACTIVE' },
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
      },
      examRequest: {
        include: {
          examInfo: {
            include: {
              examiners: {
                include: {
                  lecturer: {
                    select: { id: true, fullName: true, nip: true },
                  },
                },
              },
            },
          },
        },
      },
      guidanceLogs: {
        where: { recordStatus: 'active' },
        orderBy: { date: 'desc' },
        take: 5,
        include: {
          supervisor: {
            include: {
              lecturer: { select: { id: true, fullName: true } },
            },
          },
        },
      },
    },
  });
}

async function getAvailableLecturers() {
  return prisma.lecturer.findMany({
    where: { recordStatus: 'active' },
    select: {
      id: true,
      fullName: true,
      nip: true,
      faculty: true,
      academics: true,
      phoneNumber: true,
      status: true,
    },
    orderBy: { fullName: 'asc' },
  });
}

async function deleteThesis(thesisId: number, userId: number) {
  const student = await resolveStudent(userId);
  const thesis = await prisma.thesis.findFirst({
    where: { id: thesisId, studentId: student.id },
  });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'DRAFT') {
    throw new AppError(
      'Hanya tugas akhir dengan status Draft yang dapat dihapus',
      400,
    );
  }

  await prisma.thesisSupervisor.deleteMany({ where: { thesisId } });
  await prisma.guidanceLog.deleteMany({ where: { thesisId } });
  await prisma.thesis.delete({ where: { id: thesisId } });

  return { message: 'Tugas akhir berhasil dihapus' };
}

async function getThesisById(thesisId: number) {
  const thesis = await prisma.thesis.findUnique({
    where: { id: thesisId },
    include: {
      student: {
        select: {
          id: true,
          studentDataId: true,
          user: { select: { id: true, email: true } },
        },
      },
      supervisors: {
        where: { status: 'ACTIVE' },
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
      },
      examRequest: {
        include: {
          examInfo: {
            include: {
              examiners: {
                include: {
                  lecturer: {
                    select: { id: true, fullName: true, nip: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!thesis) throw new AppError('Thesis not found', 404);
  return thesis;
}

async function updateThesis(
  thesisId: number,
  userId: number,
  data: {
    title?: string;
    topic?: string;
    abstract?: string;
    notes?: string;
    supervisor1Id?: number | null;
    supervisor2Id?: number | null;
  },
) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'DRAFT' && thesis.status !== 'REVISION') {
    throw new AppError(
      'Can only edit thesis in DRAFT or REVISION status',
      400,
    );
  }

  const { supervisor1Id, supervisor2Id, ...updateFields } = data;

  if (
    supervisor1Id &&
    supervisor2Id &&
    Number(supervisor1Id) === Number(supervisor2Id)
  ) {
    throw new AppError(
      'Dosen Pembimbing 1 dan 2 tidak boleh orang yang sama',
      400,
    );
  }

  await prisma.thesis.update({
    where: { id: thesisId },
    data: { ...updateFields, updatedBy: userId },
  });

  if (supervisor1Id !== undefined) {
    const existingS1 = await prisma.thesisSupervisor.findFirst({
      where: { thesisId, role: 'PEMBIMBING_1', status: 'ACTIVE' },
    });
    if (supervisor1Id) {
      const s1Id = Number(supervisor1Id);
      if (existingS1) {
        await prisma.thesisSupervisor.update({
          where: { id: existingS1.id },
          data: { lecturerId: s1Id },
        });
      } else {
        await prisma.thesisSupervisor.create({
          data: {
            thesisId,
            lecturerId: s1Id,
            role: 'PEMBIMBING_1',
            status: 'ACTIVE',
          },
        });
      }
    } else if (existingS1) {
      await prisma.thesisSupervisor.delete({ where: { id: existingS1.id } });
    }
  }

  if (supervisor2Id !== undefined) {
    const existingS2 = await prisma.thesisSupervisor.findFirst({
      where: { thesisId, role: 'PEMBIMBING_2', status: 'ACTIVE' },
    });
    if (supervisor2Id) {
      const s2Id = Number(supervisor2Id);
      if (existingS2) {
        await prisma.thesisSupervisor.update({
          where: { id: existingS2.id },
          data: { lecturerId: s2Id },
        });
      } else {
        await prisma.thesisSupervisor.create({
          data: {
            thesisId,
            lecturerId: s2Id,
            role: 'PEMBIMBING_2',
            status: 'ACTIVE',
          },
        });
      }
    } else if (existingS2) {
      await prisma.thesisSupervisor.delete({ where: { id: existingS2.id } });
    }
  }

  return getThesisById(thesisId);
}

async function submitForReview(thesisId: number, userId: number) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'DRAFT' && thesis.status !== 'REVISION') {
    throw new AppError(
      'Can only submit thesis from DRAFT or REVISION status',
      400,
    );
  }

  return prisma.thesis.update({
    where: { id: thesisId },
    data: {
      status: 'SUBMITTED',
      submittedAt: new Date(),
      updatedBy: userId,
    },
  });
}

async function getAllTheses(params: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const page = params.page || 1;
  const limit = params.limit || 20;
  const where: any = { recordStatus: 'active' };
  if (params.status) where.status = params.status;
  if (params.search) {
    where.OR = [
      { title: { contains: params.search, mode: 'insensitive' } },
      {
        student: {
          studentDataId: { contains: params.search, mode: 'insensitive' },
        },
      },
    ];
  }

  const [theses, total] = await Promise.all([
    prisma.thesis.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            studentDataId: true,
            user: { select: { email: true } },
          },
        },
        supervisors: {
          where: { status: 'ACTIVE' },
          include: {
            lecturer: { select: { id: true, fullName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.thesis.count({ where }),
  ]);

  return { theses, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function approveThesis(thesisId: number, adminId: number) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'SUBMITTED') {
    throw new AppError('Can only approve SUBMITTED thesis', 400);
  }

  return prisma.thesis.update({
    where: { id: thesisId },
    data: {
      status: 'APPROVED',
      approvedAt: new Date(),
      updatedBy: adminId,
    },
  });
}

async function rejectThesis(
  thesisId: number,
  adminId: number,
  reason?: string,
) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'SUBMITTED') {
    throw new AppError('Can only reject SUBMITTED thesis', 400);
  }

  return prisma.thesis.update({
    where: { id: thesisId },
    data: {
      status: 'REJECTED',
      notes: reason || thesis.notes,
      updatedBy: adminId,
    },
  });
}

async function requestRevision(
  thesisId: number,
  adminId: number,
  reason?: string,
) {
  const thesis = await prisma.thesis.findUnique({ where: { id: thesisId } });
  if (!thesis) throw new AppError('Thesis not found', 404);
  if (thesis.status !== 'SUBMITTED') {
    throw new AppError('Can only request revision for SUBMITTED thesis', 400);
  }

  return prisma.thesis.update({
    where: { id: thesisId },
    data: {
      status: 'REVISION',
      notes: reason || thesis.notes,
      updatedBy: adminId,
    },
  });
}

export default {
  createThesis,
  getMyTheses,
  getMyThesis,
  getThesisById,
  updateThesis,
  deleteThesis,
  getAvailableLecturers,
  submitForReview,
  getAllTheses,
  approveThesis,
  rejectThesis,
  requestRevision,
  resolveStudent,
};
