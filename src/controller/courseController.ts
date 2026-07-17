import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import courseService from '../services/courseService.js';
import upload from '../middleware/upload.js';
import fs from 'fs';

const router: Router = express.Router();

const requireAdminOrLecturer = requireRole('admin', 'lecturer');

// ---------------------------------------------------------------------------
// POST /courses/import-pdf
// Import courses from PDF (admin / lecturer)
// Body: classId (number), file (PDF)
// ---------------------------------------------------------------------------
const importCoursesFromPdf = asyncHandler(async (req: any, res: Response) => {
  const classId = parseInt(req.body.classId, 10);
  
  if (isNaN(classId) || classId <= 0) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(400).json({
      success: false,
      message: 'Valid classId is required',
    });
  }

  if (!req.file || req.file.mimetype !== 'application/pdf') {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    return res.status(400).json({
      success: false,
      message: 'A PDF file is required',
    });
  }

  const result = await courseService.importCoursesFromPdf(
    classId,
    req.file.path,
    req.user.id
  );
  return res.status(201).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// POST /courses
// Create a new course (admin / lecturer)
// Body: { "title": "Data Structures", "description": "...", "classId": 1 }
// ---------------------------------------------------------------------------
const createCourse = asyncHandler(async (req: any, res: Response) => {
  const { title, classId } = req.body;

  if (!title || typeof title !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Course title is required and must be a string',
    });
  }

  if (!classId || typeof classId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'classId (number) is required',
    });
  }

  const result = await courseService.createCourse(req.body, req.user.id);
  return res.status(201).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /courses
// List all courses with optional filters and pagination
// Query: ?classId=1&search=data&skip=0&take=20
// ---------------------------------------------------------------------------
const getCourses = asyncHandler(async (req: any, res: Response) => {
  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    100,
    Math.max(1, parseInt(req.query.take as string) || 20),
  );
  const filters = {
    classId: req.query.classId
      ? parseInt(req.query.classId as string)
      : undefined,
    search: req.query.search as string | undefined,
  };

  const result = await courseService.getCourses(filters, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /courses/:id
// Get a single course with its assignments
// ---------------------------------------------------------------------------
const getCourseById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid course ID' });
  }

  const result = await courseService.getCourseById(id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PUT /courses/:id
// Update course details
// ---------------------------------------------------------------------------
const updateCourse = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid course ID' });
  }

  const result = await courseService.updateCourse(id, req.body, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// DELETE /courses/:id
// Soft-delete a course
// ---------------------------------------------------------------------------
const deleteCourse = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid course ID' });
  }

  const result = await courseService.deleteCourse(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /courses/student/my-courses
// Get courses for the authenticated student (based on class enrollment)
// ---------------------------------------------------------------------------
const getStudentCourses = asyncHandler(async (req: any, res: Response) => {
  // Find the student record for this user
  const student = await (await import('../utils/prisma.js')).default.student.findFirst({
    where: {
      creator: { id: req.user.id },
      recordStatus: 'active',
    },
  });

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student record not found for this user',
    });
  }

  const result = await courseService.getStudentCourses(student.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings
// ---------------------------------------------------------------------------
// Student route — must come before /:id to avoid conflict
router.get(
  '/student/my-courses',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getStudentCourses,
);

// Admin / Lecturer routes
router.post('/import-pdf', authenticateJWT, requireAdminOrLecturer, upload.single('file'), importCoursesFromPdf);
router.post('/', authenticateJWT, requireAdminOrLecturer, createCourse);
router.get('/', authenticateJWT, requireAdminOrLecturer, getCourses);
router.get('/:id', authenticateJWT, getCourseById);
router.put('/:id', authenticateJWT, requireAdminOrLecturer, updateCourse);
router.delete('/:id', authenticateJWT, requireAdminOrLecturer, deleteCourse);

export default router;
