import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import upload, { uploadAssignment } from '../middleware/upload.js';
import assignmentService from '../services/assignmentService.js';
import prisma from '../utils/prisma.js';

const router: Router = express.Router();

const requireAdminOrLecturer = requireRole('admin', 'lecturer');

// ---------------------------------------------------------------------------
// POST /assignments
// Create a new assignment (admin / lecturer)
// Body: { "title": "...", "courseId": 1, "dueDate": "...", "maxScore": 100 }
// ---------------------------------------------------------------------------
const createAssignment = asyncHandler(async (req: any, res: Response) => {
  const { title, courseId } = req.body;

  if (!title || typeof title !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Assignment title is required',
    });
  }

  if (!courseId || typeof courseId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'courseId (number) is required',
    });
  }

  const result = await assignmentService.createAssignment(
    req.body,
    req.user.id,
  );
  return res.status(201).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /assignments/course/:courseId
// List assignments for a course
// Query: ?skip=0&take=20
// ---------------------------------------------------------------------------
const getAssignments = asyncHandler(async (req: any, res: Response) => {
  const courseId = parseInt(req.params.courseId, 10);
  if (isNaN(courseId) || courseId <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid course ID' });
  }

  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    100,
    Math.max(1, parseInt(req.query.take as string) || 20),
  );

  const result = await assignmentService.getAssignments(courseId, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /assignments/:id
// Get a single assignment
// ---------------------------------------------------------------------------
const getAssignmentById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  const result = await assignmentService.getAssignmentById(id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PUT /assignments/:id
// Update assignment details (admin / lecturer)
// ---------------------------------------------------------------------------
const updateAssignment = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  const result = await assignmentService.updateAssignment(
    id,
    req.body,
    req.user.id,
  );
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// DELETE /assignments/:id
// Soft-delete an assignment (admin / lecturer)
// ---------------------------------------------------------------------------
const deleteAssignment = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  const result = await assignmentService.deleteAssignment(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /assignments/:id/submissions
// List all submissions for an assignment (admin / lecturer)
// Query: ?skip=0&take=50
// ---------------------------------------------------------------------------
const getSubmissions = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    200,
    Math.max(1, parseInt(req.query.take as string) || 50),
  );

  const result = await assignmentService.getSubmissions(id, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PATCH /assignments/submissions/:submissionId/grade
// Grade a submission (admin / lecturer)
// Body: { "score": 85, "feedback": "Good work!" }
// ---------------------------------------------------------------------------
const gradeSubmission = asyncHandler(async (req: any, res: Response) => {
  const submissionId = parseInt(req.params.submissionId, 10);
  if (isNaN(submissionId) || submissionId <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid submission ID' });
  }

  const { score, feedback } = req.body;

  if (score === undefined || typeof score !== 'number' || score < 0) {
    return res.status(400).json({
      success: false,
      message: 'Score is required and must be a non-negative number',
    });
  }

  const result = await assignmentService.gradeSubmission(
    submissionId,
    score,
    feedback,
  );
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// POST /assignments/:id/submit
// Student submits an assignment (with optional file upload)
// Body (multipart): content (text), file (optional)
// Body (json): { "content": "...", "fileUrl": "..." }
// ---------------------------------------------------------------------------
const submitAssignment = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  // Find the student record for this user
  const student = await prisma.student.findFirst({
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

  const data: { content?: string; fileUrl?: string } = {
    content: req.body.content,
  };

  // If a file was uploaded via multer
  if (req.file) {
    data.fileUrl = `/uploads/courses/Assignments/${req.file.filename}`;
  } else if (req.body.fileUrl) {
    data.fileUrl = req.body.fileUrl;
  }

  const result = await assignmentService.submitAssignment(
    id,
    student.id,
    data,
  );
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /assignments/:id/my-submission
// Student views their own submission
// ---------------------------------------------------------------------------
const getMySubmission = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid assignment ID' });
  }

  const student = await prisma.student.findFirst({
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

  const result = await assignmentService.getStudentSubmission(id, student.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings
// ---------------------------------------------------------------------------
// Admin / Lecturer routes
router.post('/', authenticateJWT, requireAdminOrLecturer, createAssignment);
router.get(
  '/course/:courseId',
  authenticateJWT,
  getAssignments,
);
router.get(
  '/:id/submissions',
  authenticateJWT,
  requireAdminOrLecturer,
  getSubmissions,
);
router.patch(
  '/submissions/:submissionId/grade',
  authenticateJWT,
  requireAdminOrLecturer,
  gradeSubmission,
);
router.get('/:id', authenticateJWT, getAssignmentById);
router.put('/:id', authenticateJWT, requireAdminOrLecturer, updateAssignment);
router.delete(
  '/:id',
  authenticateJWT,
  requireAdminOrLecturer,
  deleteAssignment,
);

// Student routes
router.post(
  '/:id/submit',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  uploadAssignment.single('file'),
  submitAssignment,
);
router.get(
  '/:id/my-submission',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getMySubmission,
);

export default router;
