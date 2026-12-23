import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import prisma from '../utils/prisma.js';
import krsService from '../services/krsService.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// GET /krs/my-krs
// Returns the current student's KRS for the active academic term,
// including all KRS items with course details.
// ---------------------------------------------------------------------------
const getMyKrs = asyncHandler(async (req: any, res: Response) => {
  // Resolve business user → student record (same pattern as courseController)
  const student = await prisma.student.findFirst({
    where: {
      creator: { id: req.user.id },
      recordStatus: 'active',
    },
    select: { id: true },
  });

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student record not found for this user',
    });
  }

  // Find active academic term
  const activeTerm = await prisma.academicTerm.findFirst({
    where: { isActive: true },
    select: { id: true, name: true, startDate: true, endDate: true },
  });

  if (!activeTerm) {
    return res.status(200).json({
      success: true,
      data: null,
      message: 'No active academic term',
    });
  }

  // Find KRS for this student + active term
  const krs = await prisma.krs.findFirst({
    where: {
      studentId: student.id,
      academicTermId: activeTerm.id,
    },
    include: {
      academicTerm: {
        select: { id: true, name: true, startDate: true, endDate: true },
      },
      krsItems: {
        include: {
          course: {
            select: {
              id: true,
              title: true,
              description: true,
              credits: true,
            },
          },
        },
      },
    },
  });

  if (!krs) {
    return res.status(200).json({
      success: true,
      data: {
        academicTerm: activeTerm,
        status: null,
        totalCredits: 0,
        krsItems: [],
      },
      message: 'No KRS found for active term',
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      id: krs.id,
      status: krs.status,
      totalCredits: krs.totalCredits,
      academicTerm: krs.academicTerm,
      krsItems: krs.krsItems.map((item) => ({
        id: item.id,
        course: item.course,
      })),
    },
  });
});

// ---------------------------------------------------------------------------
// POST /krs/enroll
// Add a course to the authenticated student's KRS for the active term.
// Body: { courseId: number }
// ---------------------------------------------------------------------------
const enroll = asyncHandler(async (req: any, res: Response) => {
  const { courseId } = req.body;

  if (!courseId || typeof courseId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'courseId (number) is required',
    });
  }

  // Resolve business user → student record
  const student = await prisma.student.findFirst({
    where: {
      creator: { id: req.user.id },
      recordStatus: 'active',
    },
    select: { id: true },
  });

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student record not found for this user',
    });
  }

  const result = await krsService.enrollCourse(student.id, courseId);

  return res.status(201).json({
    success: true,
    message: 'Course added to KRS',
    data: result,
  });
});

// Route bindings
router.get(
  '/my-krs',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getMyKrs,
);

router.post(
  '/enroll',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  enroll,
);

export default router;
