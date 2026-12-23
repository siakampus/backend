import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import thesisSupervisorService from '../services/thesisSupervisorService.js';

const router: Router = express.Router();

// POST /thesis/:thesisId/supervisors — assign supervisor (admin)
const assign = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const { lecturerId, role } = req.body;

  if (!lecturerId || !role) {
    return res
      .status(400)
      .json({ success: false, message: 'lecturerId and role are required' });
  }

  const result = await thesisSupervisorService.assignSupervisor(
    thesisId,
    lecturerId,
    role,
  );
  return res.status(201).json({ success: true, data: result });
});

// GET /thesis/:thesisId/supervisors — list supervisors
const list = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisSupervisorService.getSupervisors(thesisId);
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:thesisId/supervisors/:id/replace — replace supervisor (admin)
const replace = asyncHandler(async (req: any, res: Response) => {
  const supervisorId = parseInt(req.params.id);
  const { newLecturerId } = req.body;

  if (!newLecturerId) {
    return res
      .status(400)
      .json({ success: false, message: 'newLecturerId is required' });
  }

  const result = await thesisSupervisorService.replaceSupervisor(
    supervisorId,
    newLecturerId,
  );
  return res.status(200).json({ success: true, data: result });
});

router.post(
  '/:thesisId/supervisors',
  authenticateJWT,
  requireRole('admin'),
  assign,
);
router.get('/:thesisId/supervisors', authenticateJWT, list);
router.put(
  '/:thesisId/supervisors/:id/replace',
  authenticateJWT,
  requireRole('admin'),
  replace,
);

export default router;
