import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';
import fs from 'fs';
import * as pdfParseModule from 'pdf-parse';
const pdfParse = (pdfParseModule as any).default || pdfParseModule;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface CreateCourseData {
  title: string;
  description?: string;
  classId: number;
}

export interface UpdateCourseData {
  title?: string;
  description?: string;
}

export interface CourseFilters {
  classId?: number;
  search?: string;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------
export class CourseService {
  // -------------------------------------------------------------------------
  // Create course (admin / lecturer)
  // -------------------------------------------------------------------------
  async createCourse(data: CreateCourseData, userId: number) {
    // Verify the class exists
    const cls = await prisma.class.findUnique({
      where: { id: data.classId },
    });

    if (!cls || cls.recordStatus !== 'active') {
      throw new AppError('Class not found or inactive', 404);
    }

    const course = await prisma.course.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        classId: data.classId,
        recordStatus: 'active',
        createdBy: userId,
        updatedBy: userId,
      },
      include: {
        class: { select: { id: true, name: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Course created successfully', data: course };
  }

  // -------------------------------------------------------------------------
  // List courses — paginated + filterable
  // -------------------------------------------------------------------------
  async getCourses(filters: CourseFilters = {}, skip = 0, take = 20) {
    const where: any = { recordStatus: 'active' };

    if (filters.classId) {
      where.classId = filters.classId;
    }

    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [total, courses] = await prisma.$transaction([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          class: { select: { id: true, name: true } },
          creator: { select: { id: true, email: true } },
          _count: { select: { assignments: true } },
        },
      }),
    ]);

    return { data: courses, pagination: { skip, take, total } };
  }

  // -------------------------------------------------------------------------
  // Get course by ID
  // -------------------------------------------------------------------------
  async getCourseById(courseId: number) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        class: {
          include: {
            classStudents: {
              include: {
                student: {
                  include: {
                    creator: { select: { id: true, email: true } },
                  },
                },
              },
            },
            classLecturers: {
              include: {
                lecturer: {
                  include: {
                    user: { select: { id: true, email: true } },
                  },
                },
              },
            },
          },
        },
        creator: { select: { id: true, email: true } },
        updater: { select: { id: true, email: true } },
        assignments: {
          where: { recordStatus: 'active' },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            dueDate: true,
            maxScore: true,
            createdAt: true,
            _count: { select: { submissions: true } },
          },
        },
      },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found', 404);
    }

    const classStudents = course.class?.classStudents ?? [];
    const classLecturers = course.class?.classLecturers ?? [];

    const studentEmails = classStudents
      .map((cs) => cs.student?.creator?.email)
      .filter(Boolean) as string[];

    const lecturerEmails = classLecturers
      .map((cl) => cl.lecturer?.user?.email)
      .filter(Boolean) as string[];

    const allEmails = [...new Set([...studentEmails, ...lecturerEmails])];

    const authUsers = allEmails.length
      ? await prisma.authUser.findMany({
          where: { email: { in: allEmails } },
          select: { email: true, name: true },
        })
      : [];

    const authNameMap: Record<string, string> = Object.fromEntries(
      authUsers.map((u) => [u.email, u.name]),
    );

    const students = classStudents.map((cs) => {
      const email = cs.student?.creator?.email ?? '';
      const realName =
        authNameMap[email] ||
        (email ? email.split('@')[0] : 'Tanpa Nama');

      return {
        id: cs.id,
        classId: cs.classId,
        studentId: cs.studentId,
        student: {
          id: cs.student.id,
          nim: cs.student.studentDataId,
          studentDataId: cs.student.studentDataId,
          user: {
            id: cs.student.creator?.id,
            email,
            fullName: realName,
          },
        },
      };
    });

    const lecturers = classLecturers.map((cl) => {
      const email = cl.lecturer?.user?.email ?? '';
      return {
        id: cl.id,
        classId: cl.classId,
        lecturerId: cl.lecturerId,
        lecturer: {
          id: cl.lecturer.id,
          fullName:
            cl.lecturer.fullName ||
            authNameMap[email] ||
            'Tanpa Nama',
          user: {
            id: cl.lecturer.user?.id,
            email,
            fullName:
              cl.lecturer.fullName ||
              authNameMap[email] ||
              'Tanpa Nama',
          },
        },
      };
    });

    const {
      class: classRecord,
      ...courseFields
    } = course;

    return {
      data: {
        ...courseFields,
        class: {
          id: classRecord.id,
          name: classRecord.name,
          students,
          lecturers,
        },
      },
    };
  }

  // -------------------------------------------------------------------------
  // Update course
  // -------------------------------------------------------------------------
  async updateCourse(courseId: number, data: UpdateCourseData, userId: number) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found', 404);
    }

    const updated = await prisma.course.update({
      where: { id: courseId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        updatedBy: userId,
      },
      include: {
        class: { select: { id: true, name: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Course updated successfully', data: updated };
  }

  // -------------------------------------------------------------------------
  // Delete course (soft delete)
  // -------------------------------------------------------------------------
  async deleteCourse(courseId: number, userId: number) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found', 404);
    }

    await prisma.course.update({
      where: { id: courseId },
      data: { recordStatus: 'inactive', updatedBy: userId },
    });

    return { message: 'Course deleted successfully', courseId };
  }

  // -------------------------------------------------------------------------
  // Get courses for a student (based on class enrollment)
  // -------------------------------------------------------------------------
  async getStudentCourses(studentId: number) {
    const activeTerm = await prisma.academicTerm.findFirst({
      where: { isActive: true },
      select: { id: true },
    });

    const courseIds = new Set<number>();

    // Courses from approved KRS (primary — reflects courses the student has taken)
    if (activeTerm) {
      const krsItems = await prisma.krsItem.findMany({
        where: {
          krs: {
            studentId,
            academicTermId: activeTerm.id,
            status: 'APPROVED',
          },
          course: { recordStatus: 'active' },
        },
        select: { courseId: true },
      });
      for (const item of krsItems) {
        courseIds.add(item.courseId);
      }
    }

    // Courses from class enrollment (fallback for legacy data)
    const enrollments = await prisma.classStudent.findMany({
      where: { studentId },
      select: { classId: true },
    });

    if (enrollments.length > 0) {
      const classCourses = await prisma.course.findMany({
        where: {
          classId: { in: enrollments.map((e) => e.classId) },
          recordStatus: 'active',
        },
        select: { id: true },
      });
      for (const course of classCourses) {
        courseIds.add(course.id);
      }
    }

    if (courseIds.size === 0) {
      return { data: [], message: 'Student is not enrolled in any course' };
    }

    const courses = await prisma.course.findMany({
      where: {
        id: { in: [...courseIds] },
        recordStatus: 'active',
      },
      orderBy: { createdAt: 'desc' },
      include: {
        class: { select: { id: true, name: true } },
        _count: { select: { assignments: true } },
      },
    });

    return { data: courses };
  }

  // -------------------------------------------------------------------------
  // Import courses from PDF
  // -------------------------------------------------------------------------
  async importCoursesFromPdf(classId: number, filePath: string, userId: number) {
    const cls = await prisma.class.findUnique({
      where: { id: classId },
    });

    if (!cls || cls.recordStatus !== 'active') {
      throw new AppError('Class not found or inactive', 404);
    }

    try {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);

      const lines = pdfData.text
        .split('\n')
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0);

      const coursesToCreate = [];
      for (const line of lines) {
        if (line.length < 5) continue;

        let title = line;
        let description = '';
        const dashIndex = line.indexOf('-');
        if (dashIndex !== -1) {
          title = line.substring(0, dashIndex).trim();
          description = line.substring(dashIndex + 1).trim();
        }

        coursesToCreate.push({
          title: title.substring(0, 255),
          description: description || null,
          classId,
          recordStatus: 'active',
          createdBy: userId,
          updatedBy: userId,
        });
      }

      if (coursesToCreate.length === 0) {
        throw new AppError('No valid courses found in the PDF', 400);
      }

      const created = await prisma.course.createMany({
        data: coursesToCreate,
      });

      return { message: 'Courses imported successfully', count: created.count };
    } catch (error: any) {
      throw new AppError(error.message || 'Failed to parse PDF file', 500);
    } finally {
      // Clean up the uploaded file
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }
}

const courseService = new CourseService();
export default courseService;
