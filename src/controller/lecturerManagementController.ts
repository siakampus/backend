import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import lecturerService from '../services/lecturerService.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// POST /admin/lecturers
// Create a new lecturer account (admin only)
// ---------------------------------------------------------------------------
const createLecturer = asyncHandler(async (req: any, res: Response) => {
  const {
    email,
    fullName,
    nip,
    nik,
    phoneNumber,
    faculty,
    course,
    academics,
    password,
    tempPassword,
  } = req.body;

  const missing = [
    'email',
    'fullName',
    'nip',
    'nik',
    'phoneNumber',
    'faculty',
    'academics',
  ].filter((f) => !req.body[f]);
  if (missing.length) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missing.join(', ')}`,
    });
  }

  const result = await lecturerService.createLecturer(
    {
      email,
      fullName,
      nip,
      nik,
      phoneNumber,
      faculty,
      course,
      academics,
      tempPassword: password || tempPassword,
    },
    req.user.id,
  );

  return res.status(201).json({
    success: true,
    message: 'Lecturer account created successfully. Welcome email sent.',
    data: result,
  });
});

// ---------------------------------------------------------------------------
// GET /admin/lecturers
// List all lecturers with optional filters and pagination
// ---------------------------------------------------------------------------
const getLecturers = asyncHandler(async (req: any, res: Response) => {
  const skip = Math.max(0, parseInt(req.query.skip as string) || 0);
  const take = Math.min(
    100,
    Math.max(1, parseInt(req.query.take as string) || 20),
  );
  const filters = {
    faculty: req.query.faculty as string | undefined,
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
  };

  const result = await lecturerService.getLecturers(filters, skip, take);

  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /admin/lecturers/:id
// Get a single lecturer
// ---------------------------------------------------------------------------
const getLecturerById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecturer ID' });
  }

  const result = await lecturerService.getLecturerById(id);
  return res.status(200).json({ success: true, data: result });
});

// ---------------------------------------------------------------------------
// PUT /admin/lecturers/:id
// Update lecturer profile
// ---------------------------------------------------------------------------
const updateLecturer = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecturer ID' });
  }

  const {
    fullName,
    nip,
    nik,
    phoneNumber,
    faculty,
    course,
    academics,
    status,
  } = req.body;

  const result = await lecturerService.updateLecturer(
    id,
    { fullName, nip, nik, phoneNumber, faculty, course, academics, status },
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: 'Lecturer updated successfully',
    data: result,
  });
});

// ---------------------------------------------------------------------------
// PATCH /admin/lecturers/:id/deactivate
// Soft-deactivate a lecturer
// ---------------------------------------------------------------------------
const deactivateLecturer = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecturer ID' });
  }

  const result = await lecturerService.deactivateLecturer(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PATCH /admin/lecturers/:id/reactivate
// Reactivate a lecturer
// ---------------------------------------------------------------------------
const reactivateLecturer = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid lecturer ID' });
  }

  const result = await lecturerService.reactivateLecturer(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings — all require admin
// ---------------------------------------------------------------------------
router.post('/', authenticateJWT, requireAdmin, createLecturer);
router.get('/', authenticateJWT, requireAdmin, getLecturers);
router.get('/:id', authenticateJWT, requireAdmin, getLecturerById);
router.put('/:id', authenticateJWT, requireAdmin, updateLecturer);
router.patch(
  '/:id/deactivate',
  authenticateJWT,
  requireAdmin,
  deactivateLecturer,
);
router.patch(
  '/:id/reactivate',
  authenticateJWT,
  requireAdmin,
  reactivateLecturer,
);

export default router;
