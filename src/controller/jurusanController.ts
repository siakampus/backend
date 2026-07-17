import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import jurusanService from '../services/jurusanService.js';

const router: Router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC ENDPOINTS (no auth) — used for registration form dropdowns
// ─────────────────────────────────────────────────────────────────────────────

// GET /jurusan/public/faculties
router.get(
  '/public/faculties',
  asyncHandler(async (_req: any, res: Response) => {
    const result = await jurusanService.getFaculties();
    return res.status(200).json(result);
  }),
);

// GET /jurusan/public/majors?departmentId=1
router.get(
  '/public/majors',
  asyncHandler(async (req: any, res: Response) => {
    const departmentId = req.query.departmentId
      ? parseInt(req.query.departmentId as string)
      : undefined;
    const result = await jurusanService.getMajors(departmentId);
    return res.status(200).json(result);
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// FACULTY — Admin CRUD
// ─────────────────────────────────────────────────────────────────────────────

// GET /jurusan/faculties
router.get(
  '/faculties',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (_req: any, res: Response) => {
    const result = await jurusanService.getFaculties();
    return res.status(200).json(result);
  }),
);

// GET /jurusan/faculties/:id
router.get(
  '/faculties/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid faculty ID' });
    }
    const result = await jurusanService.getFacultyById(id);
    return res.status(200).json(result);
  }),
);

// POST /jurusan/faculties
router.post(
  '/faculties',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }
    const result = await jurusanService.createFaculty({ name });
    return res.status(201).json(result);
  }),
);

// PUT /jurusan/faculties/:id
router.put(
  '/faculties/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid faculty ID' });
    }
    const result = await jurusanService.updateFaculty(id, req.body);
    return res.status(200).json(result);
  }),
);

// DELETE /jurusan/faculties/:id
router.delete(
  '/faculties/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid faculty ID' });
    }
    const result = await jurusanService.deleteFaculty(id);
    return res.status(200).json(result);
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// MAJOR — Admin CRUD
// ─────────────────────────────────────────────────────────────────────────────

// GET /jurusan/majors?departmentId=1
router.get(
  '/majors',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const departmentId = req.query.departmentId
      ? parseInt(req.query.departmentId as string)
      : undefined;
    const result = await jurusanService.getMajors(departmentId);
    return res.status(200).json(result);
  }),
);

// GET /jurusan/majors/:id
router.get(
  '/majors/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid major ID' });
    }
    const result = await jurusanService.getMajorById(id);
    return res.status(200).json(result);
  }),
);

// POST /jurusan/majors
router.post(
  '/majors',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const { name, departmentId } = req.body;
    if (!name || !departmentId) {
      return res
        .status(400)
        .json({ error: 'name and departmentId are required' });
    }
    const result = await jurusanService.createMajor({
      name,
      departmentId: parseInt(departmentId, 10),
    });
    return res.status(201).json(result);
  }),
);

// PUT /jurusan/majors/:id
router.put(
  '/majors/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid major ID' });
    }
    const result = await jurusanService.updateMajor(id, req.body);
    return res.status(200).json(result);
  }),
);

// DELETE /jurusan/majors/:id
router.delete(
  '/majors/:id',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid major ID' });
    }
    const result = await jurusanService.deleteMajor(id);
    return res.status(200).json(result);
  }),
);

export default router;
