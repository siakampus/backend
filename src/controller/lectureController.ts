import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import lectureService from '../services/lectureService.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// POST /admin/lectures
// Create a new lecture (admin only)
// Body: { "name": "Math 101", "code": "MTH101", ... }
// ---------------------------------------------------------------------------
const createLecture = asyncHandler(async (req: any, res: Response) => {
  const { name } = req.body;

  if (!name || typeof name !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Lecture name is required and must be a string',
    });
  }

  const result = await lectureService.createLecture(req.body, req.user.id);

  return res.status(201).json({
    success: true,
    ...result,
  });
});

// ---------------------------------------------------------------------------
// GET /admin/lectures
// List all lectures with optional filters and pagination
// Query: ?skip=0&take=20&search=Math&semester=1
// ---------------------------------------------------------------------------
const getLectures = asyncHandler(async (req: any, res: Response) => {
  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    100,
    Math.max(1, parseInt(req.query.take as string) || 20),
  );
  const filters = {
    search: req.query.search as string | undefined,
    semester: req.query.semester
      ? parseInt(req.query.semester as string)
      : undefined,
    recordStatus: req.query.recordStatus as string | undefined,
    majorId: req.query.majorId
      ? parseInt(req.query.majorId as string)
      : undefined,
  };

  const result = await lectureService.getLectures(filters, skip, take);

  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /admin/lectures/:id
// Get a single lecture with all details
// ---------------------------------------------------------------------------
const getLectureById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const result = await lectureService.getLectureById(id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PUT /admin/lectures/:id
// Update lecture details
// Body: { "name": "Updated name", "description": "New description" }
// ---------------------------------------------------------------------------
const updateLecture = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const result = await lectureService.updateLecture(id, req.body, req.user.id);

  return res.status(200).json({
    success: true,
    ...result,
  });
});

// ---------------------------------------------------------------------------
// DELETE /admin/lectures/:id
// Soft-delete a lecture
// ---------------------------------------------------------------------------
const deleteLecture = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const result = await lectureService.deleteLecture(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// POST /admin/lectures/:id/lecturers
// Assign a lecturer to a lecture
// Body: { "lecturerId": 5 }
// ---------------------------------------------------------------------------
const assignLecturerToLecture = asyncHandler(
  async (req: any, res: Response) => {
    const lectureId = parseInt(req.params.id, 10);
    if (isNaN(lectureId) || lectureId <= 0) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid lecture ID' });
    }

    const { lecturerId } = req.body;
    if (!lecturerId || typeof lecturerId !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'lecturerId (number) is required',
      });
    }

    const result = await lectureService.assignLecturerToLecture(
      lectureId,
      lecturerId,
      req.user.id,
    );

    return res.status(201).json({ success: true, ...result });
  },
);

// ---------------------------------------------------------------------------
// DELETE /admin/lectures/:id/lecturers/:lecturerId
// Remove a lecturer from a lecture
// ---------------------------------------------------------------------------
const removeLecturerFromLecture = asyncHandler(
  async (req: any, res: Response) => {
    const lectureId = parseInt(req.params.id, 10);
    const lecturerId = parseInt(req.params.lecturerId, 10);

    if (
      isNaN(lectureId) ||
      lectureId <= 0 ||
      isNaN(lecturerId) ||
      lecturerId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lecture ID or lecturer ID',
      });
    }

    const result = await lectureService.removeLecturerFromLecture(
      lectureId,
      lecturerId,
    );
    return res.status(200).json({ success: true, ...result });
  },
);

// ---------------------------------------------------------------------------
// GET /admin/lectures/:id/lecturers
// List all lecturers assigned to a lecture
// ---------------------------------------------------------------------------
const getLecturersInLecture = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const result = await lectureService.getLecturersInLecture(id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// POST /admin/lectures/:id/students
// Add a student to a lecture
// Body: { "studentId": 10 }
// ---------------------------------------------------------------------------
const addStudentToLecture = asyncHandler(async (req: any, res: Response) => {
  const lectureId = parseInt(req.params.id, 10);
  if (isNaN(lectureId) || lectureId <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const { studentId } = req.body;
  if (!studentId || typeof studentId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'studentId (number) is required',
    });
  }

  const result = await lectureService.addStudentToLecture(
    lectureId,
    studentId,
    req.user.id,
  );

  return res.status(201).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// DELETE /admin/lectures/:id/students/:studentId
// Remove a student from a lecture
// ---------------------------------------------------------------------------
const removeStudentFromLecture = asyncHandler(
  async (req: any, res: Response) => {
    const lectureId = parseInt(req.params.id, 10);
    const studentId = parseInt(req.params.studentId, 10);

    if (
      isNaN(lectureId) ||
      lectureId <= 0 ||
      isNaN(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lecture ID or student ID',
      });
    }

    const result = await lectureService.removeStudentFromLecture(
      lectureId,
      studentId,
    );
    return res.status(200).json({ success: true, ...result });
  },
);

// ---------------------------------------------------------------------------
// GET /admin/lectures/:id/students
// List all students in a lecture
// Query: ?skip=0&take=50
// ---------------------------------------------------------------------------
const getStudentsInLecture = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    200,
    Math.max(1, parseInt(req.query.take as string) || 50),
  );

  const result = await lectureService.getStudentsInLecture(id, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /admin/lectures/:id/attendance
// Get attendance records for a lecture
// Query: ?skip=0&take=50
// ---------------------------------------------------------------------------
const getLectureAttendance = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecture ID' });
  }

  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    200,
    Math.max(1, parseInt(req.query.take as string) || 50),
  );

  const result = await lectureService.getLectureAttendance(id, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings — all require admin authentication
// ---------------------------------------------------------------------------
router.post('/', authenticateJWT, requireAdmin, createLecture);
router.get('/', authenticateJWT, requireAdmin, getLectures);
router.get('/:id', authenticateJWT, requireAdmin, getLectureById);
router.put('/:id', authenticateJWT, requireAdmin, updateLecture);
router.delete('/:id', authenticateJWT, requireAdmin, deleteLecture);

// Lecturer assignment
router.post(
  '/:id/lecturers',
  authenticateJWT,
  requireAdmin,
  assignLecturerToLecture,
);
router.delete(
  '/:id/lecturers/:lecturerId',
  authenticateJWT,
  requireAdmin,
  removeLecturerFromLecture,
);
router.get(
  '/:id/lecturers',
  authenticateJWT,
  requireAdmin,
  getLecturersInLecture,
);

// Student enrollment
router.post(
  '/:id/students',
  authenticateJWT,
  requireAdmin,
  addStudentToLecture,
);
router.delete(
  '/:id/students/:studentId',
  authenticateJWT,
  requireAdmin,
  removeStudentFromLecture,
);
router.get(
  '/:id/students',
  authenticateJWT,
  requireAdmin,
  getStudentsInLecture,
);

// Attendance
router.get(
  '/:id/attendance',
  authenticateJWT,
  requireAdmin,
  getLectureAttendance,
);

export default router;
