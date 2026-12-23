import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import thesisExamService from '../services/thesisExamService.js';

const router: Router = express.Router();

// POST /thesis/:thesisId/exam/request — student requests exam
const requestExam = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.requestExam(
    thesisId,
    req.user.id,
    req.body.notes,
  );
  return res
    .status(201)
    .json({ success: true, message: 'Exam requested', data: result });
});

// GET /thesis/:thesisId/exam/request — get exam request status
const getRequest = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.getExamRequest(thesisId);
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:thesisId/exam/approve — admin approves exam request
const approveRequest = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.approveExamRequest(
    thesisId,
    req.user.id,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Exam request approved', data: result });
});

// PUT /thesis/:thesisId/exam/reject — admin rejects exam request
const rejectRequest = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.rejectExamRequest(
    thesisId,
    req.user.id,
    req.body.reason,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Exam request rejected', data: result });
});

// POST /thesis/:thesisId/exam/schedule — admin schedules exam
const schedule = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.scheduleExam(
    thesisId,
    req.body,
    req.user.id,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Exam scheduled', data: result });
});

// GET /thesis/:thesisId/exam/info — get exam info
const getInfo = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.getExamInfo(thesisId);
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:thesisId/exam/result — admin sets exam result
const setResult = asyncHandler(async (req: any, res: Response) => {
  const thesisId = parseInt(req.params.thesisId);
  const result = await thesisExamService.setExamResult(
    thesisId,
    req.body,
    req.user.id,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Exam result saved', data: result });
});

router.post(
  '/:thesisId/exam/request',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  requestExam,
);
router.get('/:thesisId/exam/request', authenticateJWT, getRequest);
router.put(
  '/:thesisId/exam/approve',
  authenticateJWT,
  requireRole('admin'),
  approveRequest,
);
router.put(
  '/:thesisId/exam/reject',
  authenticateJWT,
  requireRole('admin'),
  rejectRequest,
);
router.post(
  '/:thesisId/exam/schedule',
  authenticateJWT,
  requireRole('admin'),
  schedule,
);
router.get('/:thesisId/exam/info', authenticateJWT, getInfo);
router.put(
  '/:thesisId/exam/result',
  authenticateJWT,
  requireRole('admin'),
  setResult,
);

export default router;
