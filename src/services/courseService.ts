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
          select: { 
            id: true, 
            name: true,
            classStudents: {
              include: {
                student: {
                  include: {
                    creator: { select: { id: true, email: true } }
                  }
                }
              }
            },
            classLecturers: {
              include: {
                lecturer: {
                  include: {
                    user: { select: { id: true, email: true } }
                  }
                }
              }
            }
          } 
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

    // Batch-fetch real names from AuthUser (keyed by email) for students & lecturers
    const classStudents: any[] = (course.class as any)?.classStudents ?? [];
    const classLecturers: any[] = (course.class as any)?.classLecturers ?? [];

    const studentEmails = classStudents
      .map((cs: any) => cs.student?.creator?.email)
      .filter(Boolean) as string[];

    const lecturerEmails = classLecturers
      .map((cl: any) => cl.lecturer?.user?.email)
      .filter(Boolean) as string[];

    const allEmails = [...new Set([...studentEmails, ...lecturerEmails])];

    // Single batch query for real names stored in BetterAuth's auth_users table
    const authUsers = await prisma.authUser.findMany({
      where: { email: { in: allEmails } },
      select: { email: true, name: true },
    });
    const authNameMap: Record<string, string> = Object.fromEntries(
      authUsers.map((u) => [u.email, u.name]),
    );

    // Map classStudents → students
    if (course.class && (course.class as any).classStudents) {
      (course.class as any).students = classStudents.map((cs: any) => {
        const email: string = cs.student?.creator?.email ?? '';
        const realName = authNameMap[email] || (email ? email.split('@')[0] : 'Tanpa Nama');
        return {
          ...cs,
          student: {
            ...cs.student,
            nim: cs.student.studentDataId,
            user: {
              id: cs.student.creator?.id,
              email,
              fullName: realName,
            },
          },
        };
      });
      delete (course.class as any).classStudents;
    }

    // Map classLecturers → lecturers
    if (course.class && (course.class as any).classLecturers) {
      (course.class as any).lecturers = classLecturers.map((cl: any) => {
        const email: string = cl.lecturer?.user?.email ?? '';
        return {
          ...cl,
          lecturer: {
            ...cl.lecturer,
            user: {
              id: cl.lecturer.user?.id,
              email,
              fullName: cl.lecturer.fullName || authNameMap[email] || 'Tanpa Nama',
            },
          },
        };
      });
      delete (course.class as any).classLecturers;
    }

    return { data: course };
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
    // Find all classes the student is enrolled in
    const enrollments = await prisma.classStudent.findMany({
      where: { studentId },
      select: { classId: true },
    });

    if (enrollments.length === 0) {
      return { data: [], message: 'Student is not enrolled in any class' };
    }

    const classIds = enrollments.map((e) => e.classId);

    const courses = await prisma.course.findMany({
      where: {
        classId: { in: classIds },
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
