import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireLecturer } from '../middleware/auth.js';
import assistantLecturerService from '../services/assistantLecturerService.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// POST /lecturer/assistants/assign
// Lecturer assigns a student as assistant lecturer
// Body: { "studentUserId": 42 }
// ---------------------------------------------------------------------------
const assignAssistant = asyncHandler(async (req: any, res: Response) => {
  const { studentUserId } = req.body;

  if (!studentUserId || typeof studentUserId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'studentUserId (number) is required',
    });
  }

  // Prevent self-assignment
  if (studentUserId === req.user.id) {
    return res.status(400).json({
      success: false,
      message: 'You cannot assign yourself as assistant lecturer',
    });
  }

  const result = await assistantLecturerService.assignAssistant(
    studentUserId,
    req.user.id,
  );

  return res.status(200).json({ success: true, data: result });
});

// ---------------------------------------------------------------------------
// DELETE /lecturer/assistants/remove
// Lecturer removes assistant lecturer role from a user
// Body: { "studentUserId": 42 }
// ---------------------------------------------------------------------------
const removeAssistant = asyncHandler(async (req: any, res: Response) => {
  const { studentUserId } = req.body;

  if (!studentUserId || typeof studentUserId !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'studentUserId (number) is required',
    });
  }

  const result = await assistantLecturerService.removeAssistant(
    studentUserId,
    req.user.id,
  );

  return res.status(200).json({ success: true, data: result });
});

// ---------------------------------------------------------------------------
// GET /lecturer/assistants
// List all current assistant lecturers (system-wide)
// Query: ?skip=0&take=20
// ---------------------------------------------------------------------------
const listAssistants = asyncHandler(async (req: any, res: Response) => {
  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(100, Math.max(1, parseInt(req.query.take as string) || 20));

  const result = await assistantLecturerService.listAssistants(skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings — all require authenticated lecturer
// ---------------------------------------------------------------------------
router.post('/assign', authenticateJWT, requireLecturer, assignAssistant);
router.delete('/remove', authenticateJWT, requireLecturer, removeAssistant);
router.get('/', authenticateJWT, requireLecturer, listAssistants);

export default router;
