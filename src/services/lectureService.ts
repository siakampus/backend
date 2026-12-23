import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface CreateLectureData {
  name: string;
  code?: string;
  description?: string;
  semester?: number;
  credits?: number;
}

export interface UpdateLectureData {
  name?: string;
  code?: string;
  description?: string;
  semester?: number;
  credits?: number;
}

export interface LectureFilters {
  search?: string; // searches in name/code
  semester?: number;
  recordStatus?: string;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------
export class LectureService {
  // -------------------------------------------------------------------------
  // Create lecture (admin only)
  // -------------------------------------------------------------------------
  async createLecture(data: CreateLectureData, adminId: number) {
    const semesterVal =
      data.semester !== undefined && data.semester !== null && (data.semester as any) !== ''
        ? parseInt(String(data.semester), 10) || null
        : null;

    const lecture = await prisma.class.create({
      data: {
        name: data.name,
        semester: semesterVal,
        recordStatus: 'active',
        createdBy: adminId,
        updatedBy: adminId,
      },
    });

    return {
      message: 'Lecture created successfully',
      data: lecture,
    };
  }

  // -------------------------------------------------------------------------
  // List lectures — paginated + filterable
  // -------------------------------------------------------------------------
  async getLectures(filters: LectureFilters = {}, skip = 0, take = 20) {
    const where: any = { recordStatus: 'active' };

    if (filters.search) {
      where.OR = [{ name: { contains: filters.search, mode: 'insensitive' } }];
    }
    if (filters.semester !== undefined && filters.semester !== null && !isNaN(Number(filters.semester))) {
      where.semester = Number(filters.semester);
    }
    if (filters.recordStatus) {
      where.recordStatus = filters.recordStatus;
    }

    const [total, lectures] = await prisma.$transaction([
      prisma.class.count({ where }),
      prisma.class.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          classStudents: {
            include: {
              student: true,
            },
          },
          classLecturers: {
            include: {
              lecturer: {
                include: {
                  user: {
                    select: {
                      id: true,
                      email: true,
                      profilePicture: true,
                    },
                  },
                },
              },
            },
          },
          creator: {
            select: {
              id: true,
              email: true,
            },
          },
          updater: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      data: lectures,
      pagination: { skip, take, total },
    };
  }

  // -------------------------------------------------------------------------
  // Get lecture by ID
  // -------------------------------------------------------------------------
  async getLectureById(lectureId: number) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
      include: {
        classStudents: {
          include: {
            student: {
              include: {
                creator: {
                  select: {
                    id: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
        classLecturers: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                    profilePicture: true,
                  },
                },
              },
            },
          },
        },
        attendances: {
          select: {
            id: true,
            studentId: true,
            presenseDate: true,
          },
          orderBy: {
            presenseDate: 'desc',
          },
          take: 10,
        },
        creator: {
          select: {
            id: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    return { data: lecture };
  }

  // -------------------------------------------------------------------------
  // Update lecture
  // -------------------------------------------------------------------------
  async updateLecture(
    lectureId: number,
    data: UpdateLectureData,
    adminId: number,
  ) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    const semesterVal =
      data.semester !== undefined
        ? data.semester !== null && (data.semester as any) !== ''
          ? parseInt(String(data.semester), 10) || null
          : null
        : undefined;

    const updated = await prisma.class.update({
      where: { id: lectureId },
      data: {
        ...(data.name && { name: data.name }),
        ...(semesterVal !== undefined ? { semester: semesterVal } : {}),
        updatedBy: adminId,
      },
      include: {
        classStudents: {
          include: {
            student: true,
          },
        },
        classLecturers: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return {
      message: 'Lecture updated successfully',
      data: updated,
    };
  }

  // -------------------------------------------------------------------------
  // Delete lecture (soft delete)
  // -------------------------------------------------------------------------
  async deleteLecture(lectureId: number, adminId: number) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    await prisma.class.update({
      where: { id: lectureId },
      data: {
        recordStatus: 'inactive',
        updatedBy: adminId,
      },
    });

    return {
      message: 'Lecture deleted successfully',
      lectureId,
    };
  }

  // -------------------------------------------------------------------------
  // Assign lecturer to lecture
  // -------------------------------------------------------------------------
  async assignLecturerToLecture(
    lectureId: number,
    lecturerId: number,
    adminId: number,
  ) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    const lecturer = await prisma.lecturer.findUnique({
      where: { id: lecturerId },
    });

    if (!lecturer) {
      throw new AppError('Lecturer not found', 404);
    }

    // Check if already assigned
    const existing = await prisma.classLecturer.findFirst({
      where: {
        classId: lectureId,
        lecturerId,
      },
    });

    if (existing) {
      throw new AppError('Lecturer is already assigned to this lecture', 409);
    }

    const assignment = await prisma.classLecturer.create({
      data: {
        classId: lectureId,
        lecturerId,
      },
      include: {
        lecturer: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                profilePicture: true,
              },
            },
          },
        },
      },
    });

    return {
      message: 'Lecturer assigned to lecture successfully',
      data: assignment,
    };
  }

  // -------------------------------------------------------------------------
  // Remove lecturer from lecture
  // -------------------------------------------------------------------------
  async removeLecturerFromLecture(lectureId: number, lecturerId: number) {
    const assignment = await prisma.classLecturer.findFirst({
      where: {
        classId: lectureId,
        lecturerId,
      },
    });

    if (!assignment) {
      throw new AppError('Lecturer is not assigned to this lecture', 404);
    }

    await prisma.classLecturer.delete({
      where: { id: assignment.id },
    });

    return {
      message: 'Lecturer removed from lecture successfully',
      lectureId,
      lecturerId,
    };
  }

  // -------------------------------------------------------------------------
  // List lecturers assigned to a lecture
  // -------------------------------------------------------------------------
  async getLecturersInLecture(lectureId: number) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
      include: {
        classLecturers: {
          include: {
            lecturer: {
              include: {
                user: {
                  select: {
                    id: true,
                    email: true,
                    profilePicture: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    return {
      lectureId,
      lectureName: lecture.name,
      lecturers: lecture.classLecturers,
    };
  }

  // -------------------------------------------------------------------------
  // Add student to lecture
  // -------------------------------------------------------------------------
  async addStudentToLecture(
    lectureId: number,
    studentId: number,
    adminId: number,
  ) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      throw new AppError('Student not found', 404);
    }

    // Check if already enrolled
    const existing = await prisma.classStudent.findFirst({
      where: {
        classId: lectureId,
        studentId,
      },
    });

    if (existing) {
      throw new AppError('Student is already enrolled in this lecture', 409);
    }

    const enrollment = await prisma.classStudent.create({
      data: {
        classId: lectureId,
        studentId,
      },
      include: {
        student: true,
      },
    });

    return {
      message: 'Student added to lecture successfully',
      data: enrollment,
    };
  }

  // -------------------------------------------------------------------------
  // Remove student from lecture
  // -------------------------------------------------------------------------
  async removeStudentFromLecture(lectureId: number, studentId: number) {
    const enrollment = await prisma.classStudent.findFirst({
      where: {
        classId: lectureId,
        studentId,
      },
    });

    if (!enrollment) {
      throw new AppError('Student is not enrolled in this lecture', 404);
    }

    await prisma.classStudent.delete({
      where: { id: enrollment.id },
    });

    return {
      message: 'Student removed from lecture successfully',
      lectureId,
      studentId,
    };
  }

  // -------------------------------------------------------------------------
  // List students in lecture
  // -------------------------------------------------------------------------
  async getStudentsInLecture(lectureId: number, skip = 0, take = 20) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    const [total, students] = await prisma.$transaction([
      prisma.classStudent.count({
        where: { classId: lectureId },
      }),
      prisma.classStudent.findMany({
        where: { classId: lectureId },
        skip,
        take,
        include: {
          student: {
            include: {
              creator: {
                select: {
                  id: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { id: 'asc' },
      }),
    ]);

    return {
      lectureId,
      lectureName: lecture.name,
      students,
      pagination: { skip, take, total },
    };
  }

  // -------------------------------------------------------------------------
  // Get lecture attendance summary
  // -------------------------------------------------------------------------
  async getLectureAttendance(lectureId: number, skip = 0, take = 50) {
    const lecture = await prisma.class.findUnique({
      where: { id: lectureId },
    });

    if (!lecture) {
      throw new AppError('Lecture not found', 404);
    }

    const [total, attendance] = await prisma.$transaction([
      prisma.attendance.count({
        where: { classId: lectureId },
      }),
      prisma.attendance.findMany({
        where: { classId: lectureId },
        skip,
        take,
        orderBy: { presenseDate: 'desc' },
        include: {
          creator: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      lectureId,
      lectureName: lecture.name,
      attendance,
      pagination: { skip, take, total },
    };
  }
}

const lectureService = new LectureService();
export default lectureService;
