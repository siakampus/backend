import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import guidanceLogService from '../services/guidanceLogService.js';

const router: Router = express.Router();

// POST /thesis/:thesisId/guidance — create guidance log
const create = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const { supervisorId, date, topic, notes, studentNotes, progress, fileUrl } =
    req.body;

  if (!supervisorId || !date || !topic || !notes) {
    return res.status(400).json({
      success: false,
      message: 'supervisorId, date, topic, and notes are required',
    });
  }

  const result = await guidanceLogService.createLog(
    thesisId,
    { supervisorId, date, topic, notes, studentNotes, progress, fileUrl },
    req.user.id,
  );
  return res.status(201).json({ success: true, data: result });
});

// GET /thesis/:thesisId/guidance — list guidance logs
const list = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await guidanceLogService.getLogs(thesisId);
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:thesisId/guidance/:id — update guidance log
const update = asyncHandler(async (req: any, res: Response) => {
  const logId = parseInt(req.params.id);
  const result = await guidanceLogService.updateLog(
    logId,
    req.body,
    req.user.id,
  );
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:thesisId/guidance/:id/confirm — lecturer confirms log
const confirm = asyncHandler(async (req: any, res: Response) => {
  const logId = parseInt(req.params.id);
  const result = await guidanceLogService.confirmLog(logId, req.user.id);
  return res
    .status(200)
    .json({ success: true, message: 'Guidance log confirmed', data: result });
});

// GET /thesis/:thesisId/guidance/count — confirmed count
const confirmedCount = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const count = await guidanceLogService.getConfirmedCount(thesisId);
  return res.status(200).json({ success: true, data: { confirmedCount: count } });
});

router.post(
  '/:thesisId/guidance',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa', 'lecturer'),
  create,
);
router.get('/:thesisId/guidance', authenticateJWT, list);
router.get('/:thesisId/guidance/count', authenticateJWT, confirmedCount);
router.put(
  '/:thesisId/guidance/:id',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa', 'lecturer'),
  update,
);
router.put(
  '/:thesisId/guidance/:id/confirm',
  authenticateJWT,
  requireRole('lecturer'),
  confirm,
);

export default router;
