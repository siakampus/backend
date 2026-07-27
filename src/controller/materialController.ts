import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { uploadDocument } from '../middleware/upload.js';
import materialService from '../services/materialService.js';
import prisma from '../utils/prisma.js';

const router: Router = express.Router();

const requireAdminOrLecturer = requireRole('admin', 'lecturer');

// ---------------------------------------------------------------------------
// POST /materials
// Create a new material (admin / lecturer)
// Body: { "title": "...", "courseId": 1 }
// ---------------------------------------------------------------------------
const createMaterial = asyncHandler(async (req: any, res: Response) => {
  const { title, courseId, description } = req.body;

  if (!title || typeof title !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Material title is required',
    });
  }

  // Handle courseId which might come as a string if uploaded via FormData
  const parsedCourseId = parseInt(courseId, 10);
  if (isNaN(parsedCourseId) || parsedCourseId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'courseId (number) is required',
    });
  }

  const data: { title: string; courseId: number; description?: string; fileUrl?: string } = {
    title,
    courseId: parsedCourseId,
    description,
  };

  if (req.file) {
    data.fileUrl = `/uploads/courses/Materials/${req.file.filename}`;
  } else if (req.body.fileUrl) {
    data.fileUrl = req.body.fileUrl;
  }

  const result = await materialService.createMaterial(data, req.user.id);
  return res.status(201).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /materials/course/:courseId
// List materials for a course
// Query: ?skip=0&take=20
// ---------------------------------------------------------------------------
const getMaterials = asyncHandler(async (req: any, res: Response) => {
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

  const result = await materialService.getMaterials(courseId, skip, take);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// GET /materials/:id
// Get a single material
// ---------------------------------------------------------------------------
const getMaterialById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid material ID' });
  }

  const result = await materialService.getMaterialById(id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// PUT /materials/:id
// Update material details (admin / lecturer)
// ---------------------------------------------------------------------------
const updateMaterial = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid material ID' });
  }

  const data: any = { ...req.body };

  if (req.file) {
    data.fileUrl = `/uploads/courses/Materials/${req.file.filename}`;
  }

  const result = await materialService.updateMaterial(id, data, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// DELETE /materials/:id
// Soft-delete a material (admin / lecturer)
// ---------------------------------------------------------------------------
const deleteMaterial = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res
      .status(400)
      .json({ success: false, message: 'Invalid material ID' });
  }

  const result = await materialService.deleteMaterial(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// ---------------------------------------------------------------------------
// Route bindings
// ---------------------------------------------------------------------------
router.post('/', authenticateJWT, requireAdminOrLecturer, uploadDocument.single('file'), createMaterial);
router.get('/course/:courseId', authenticateJWT, getMaterials);
router.get('/:id', authenticateJWT, getMaterialById);
router.put('/:id', authenticateJWT, requireAdminOrLecturer, uploadDocument.single('file'), updateMaterial);
router.delete('/:id', authenticateJWT, requireAdminOrLecturer, deleteMaterial);

export default router;
