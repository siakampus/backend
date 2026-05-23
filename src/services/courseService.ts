import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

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
        class: { select: { id: true, name: true } },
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
}

const courseService = new CourseService();
export default courseService;
