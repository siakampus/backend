import express, { Response, Router } from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import admissionPathService from '../services/admissionPathService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router: Router = express.Router();

// ── Student / Public routes ───────────────────────────────────────────────────

const getActiveAdmissionPaths = asyncHandler(
  async (_req: any, res: Response) => {
    const paths = await admissionPathService.getActiveAdmissionPaths();
    return res.status(200).json(paths);
  },
);

const selectAdmissionPath = asyncHandler(async (req: any, res: Response) => {
  const { admissionPathId } = req.body;
  const userId = req.user.id;

  if (!admissionPathId) {
    const error = new Error('admissionPathId is required');
    (error as any).statusCode = 400;
    throw error;
  }

  const result = await admissionPathService.selectAdmissionPath(
    userId,
    admissionPathId,
  );
  return res.status(201).json(result);
});

const getSelectedAdmissionPath = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const result =
      await admissionPathService.getSelectedAdmissionPath(userId);
    return res.status(200).json(result);
  },
);

// ── Admin: list all ───────────────────────────────────────────────────────────

const getAllAdmissionPaths = asyncHandler(async (req: any, res: Response) => {
  const skip = parseInt(req.query.skip) || 0;
  const take = parseInt(req.query.take) || 10;
  const result = await admissionPathService.getAllAdmissionPaths(skip, take);
  return res.status(200).json(result);
});

// ── Admin: create ─────────────────────────────────────────────────────────────

const createAdmissionPath = asyncHandler(async (req: any, res: Response) => {
  const { name, description, startDate, endDate, status } = req.body;

  if (!name || !startDate || !endDate) {
    return res
      .status(400)
      .json({ error: 'name, startDate, and endDate are required' });
  }

  const result = await admissionPathService.createAdmissionPath({
    name,
    description,
    startDate,
    endDate,
    status,
  });
  return res.status(201).json(result);
});

// ── Admin: update ─────────────────────────────────────────────────────────────

const updateAdmissionPath = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid admission path ID' });
  }
  const result = await admissionPathService.updateAdmissionPath(id, req.body);
  return res.status(200).json(result);
});

// ── Admin: delete ─────────────────────────────────────────────────────────────

const deleteAdmissionPath = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid admission path ID' });
  }
  const result = await admissionPathService.deleteAdmissionPath(id);
  return res.status(200).json(result);
});

// ── Admin: toggle status ──────────────────────────────────────────────────────

const patchAdmissionPathStatus = asyncHandler(
  async (req: any, res: Response) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid admission path ID' });
    }
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'status is required' });
    }
    const result = await admissionPathService.patchAdmissionPathStatus(
      id,
      status,
    );
    return res.status(200).json(result);
  },
);

// ── Route bindings ────────────────────────────────────────────────────────────

// Student / Public
router.get('/active', getActiveAdmissionPaths);
router.post('/select', authenticateJWT, selectAdmissionPath);
router.get('/selected', authenticateJWT, getSelectedAdmissionPath);

// Admin CRUD
router.get('/', authenticateJWT, requireAdmin, getAllAdmissionPaths);
router.post('/', authenticateJWT, requireAdmin, createAdmissionPath);
router.put('/:id', authenticateJWT, requireAdmin, updateAdmissionPath);
router.delete('/:id', authenticateJWT, requireAdmin, deleteAdmissionPath);
router.patch(
  '/:id/status',
  authenticateJWT,
  requireAdmin,
  patchAdmissionPathStatus,
);

export default router;
