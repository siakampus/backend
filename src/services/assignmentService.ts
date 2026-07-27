import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface CreateAssignmentData {
  title: string;
  description?: string;
  courseId: number;
  dueDate?: string; // ISO date string
  maxScore?: number;
  fileUrl?: string;
}

export interface UpdateAssignmentData {
  title?: string;
  description?: string;
  dueDate?: string | null;
  maxScore?: number | null;
  fileUrl?: string | null;
}

export interface SubmitAssignmentData {
  content?: string;
  fileUrl?: string;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------
export class AssignmentService {
  // -------------------------------------------------------------------------
  // Create assignment (admin / lecturer)
  // -------------------------------------------------------------------------
  async createAssignment(data: CreateAssignmentData, userId: number) {
    const course = await prisma.course.findUnique({
      where: { id: data.courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found or inactive', 404);
    }

    const assignment = await prisma.assignment.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        fileUrl: data.fileUrl ?? null,
        courseId: data.courseId,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        maxScore: data.maxScore ?? null,
        recordStatus: 'active',
        createdBy: userId,
        updatedBy: userId,
      },
      include: {
        course: { select: { id: true, title: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Assignment created successfully', data: assignment };
  }

  // -------------------------------------------------------------------------
  // List assignments for a course
  // -------------------------------------------------------------------------
  async getAssignments(courseId: number, skip = 0, take = 20) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found', 404);
    }

    const where = { courseId, recordStatus: 'active' as const };

    const [total, assignments] = await prisma.$transaction([
      prisma.assignment.count({ where }),
      prisma.assignment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, email: true } },
          _count: { select: { submissions: true } },
        },
      }),
    ]);

    return {
      courseId,
      courseTitle: course.title,
      data: assignments,
      pagination: { skip, take, total },
    };
  }

  // -------------------------------------------------------------------------
  // Get assignment by ID
  // -------------------------------------------------------------------------
  async getAssignmentById(assignmentId: number) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: {
          select: { id: true, title: true, classId: true },
        },
        creator: { select: { id: true, email: true } },
        updater: { select: { id: true, email: true } },
        _count: { select: { submissions: true } },
      },
    });

    if (!assignment || assignment.recordStatus !== 'active') {
      throw new AppError('Assignment not found', 404);
    }

    return { data: assignment };
  }

  // -------------------------------------------------------------------------
  // Update assignment
  // -------------------------------------------------------------------------
  async updateAssignment(
    assignmentId: number,
    data: UpdateAssignmentData,
    userId: number,
  ) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.recordStatus !== 'active') {
      throw new AppError('Assignment not found', 404);
    }

    const updated = await prisma.assignment.update({
      where: { id: assignmentId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.fileUrl !== undefined && { fileUrl: data.fileUrl }),
        ...(data.dueDate !== undefined && {
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
        }),
        ...(data.maxScore !== undefined && { maxScore: data.maxScore }),
        updatedBy: userId,
      },
      include: {
        course: { select: { id: true, title: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Assignment updated successfully', data: updated };
  }

  // -------------------------------------------------------------------------
  // Delete assignment (soft delete)
  // -------------------------------------------------------------------------
  async deleteAssignment(assignmentId: number, userId: number) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.recordStatus !== 'active') {
      throw new AppError('Assignment not found', 404);
    }

    await prisma.assignment.update({
      where: { id: assignmentId },
      data: { recordStatus: 'inactive', updatedBy: userId },
    });

    return { message: 'Assignment deleted successfully', assignmentId };
  }

  // -------------------------------------------------------------------------
  // Submit assignment (student)
  // -------------------------------------------------------------------------
  async submitAssignment(
    assignmentId: number,
    studentId: number,
    data: SubmitAssignmentData,
  ) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: {
        course: { select: { classId: true } },
      },
    });

    if (!assignment || assignment.recordStatus !== 'active') {
      throw new AppError('Assignment not found', 404);
    }

    // Check if the student is enrolled in the class
    const enrollment = await prisma.classStudent.findFirst({
      where: { classId: assignment.course.classId, studentId },
    });

    if (!enrollment) {
      throw new AppError(
        'Student is not enrolled in the class for this assignment',
        403,
      );
    }

    // Check for due date
    if (assignment.dueDate && new Date() > assignment.dueDate) {
      throw new AppError('Assignment submission deadline has passed', 400);
    }

    // Upsert — allow resubmission
    const submission = await prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: { assignmentId, studentId },
      },
      create: {
        assignmentId,
        studentId,
        content: data.content ?? null,
        fileUrl: data.fileUrl ?? null,
        recordStatus: 'active',
      },
      update: {
        content: data.content ?? null,
        fileUrl: data.fileUrl ?? null,
        submittedAt: new Date(),
      },
      include: {
        assignment: { select: { id: true, title: true } },
      },
    });

    return { message: 'Assignment submitted successfully', data: submission };
  }

  // -------------------------------------------------------------------------
  // Get submissions for an assignment (lecturer / admin)
  // -------------------------------------------------------------------------
  async getSubmissions(assignmentId: number, skip = 0, take = 50) {
    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
    });

    if (!assignment || assignment.recordStatus !== 'active') {
      throw new AppError('Assignment not found', 404);
    }

    const where = { assignmentId, recordStatus: 'active' as const };

    const [total, submissions] = await prisma.$transaction([
      prisma.assignmentSubmission.count({ where }),
      prisma.assignmentSubmission.findMany({
        where,
        skip,
        take,
        orderBy: { submittedAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              studentDataId: true,
              creator: { select: { id: true, email: true } },
            },
          },
        },
      }),
    ]);

    return {
      assignmentId,
      assignmentTitle: assignment.title,
      data: submissions,
      pagination: { skip, take, total },
    };
  }

  // -------------------------------------------------------------------------
  // Get student's own submission
  // -------------------------------------------------------------------------
  async getStudentSubmission(assignmentId: number, studentId: number) {
    const submission = await prisma.assignmentSubmission.findUnique({
      where: {
        assignmentId_studentId: { assignmentId, studentId },
      },
      include: {
        assignment: {
          select: { id: true, title: true, dueDate: true, maxScore: true },
        },
      },
    });

    if (!submission) {
      return { data: null, message: 'No submission found' };
    }

    return { data: submission };
  }

  // -------------------------------------------------------------------------
  // Grade a submission (lecturer / admin)
  // -------------------------------------------------------------------------
  async gradeSubmission(
    submissionId: number,
    score: number,
    feedback: string | undefined,
  ) {
    const submission = await prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: { select: { maxScore: true } },
      },
    });

    if (!submission || submission.recordStatus !== 'active') {
      throw new AppError('Submission not found', 404);
    }

    if (
      submission.assignment.maxScore !== null &&
      score > submission.assignment.maxScore
    ) {
      throw new AppError(
        `Score cannot exceed max score of ${submission.assignment.maxScore}`,
        400,
      );
    }

    const updated = await prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        score,
        feedback: feedback ?? null,
      },
      include: {
        assignment: { select: { id: true, title: true } },
        student: {
          select: {
            id: true,
            studentDataId: true,
            creator: { select: { id: true, email: true } },
          },
        },
      },
    });

    return { message: 'Submission graded successfully', data: updated };
  }
}

const assignmentService = new AssignmentService();
export default assignmentService;
