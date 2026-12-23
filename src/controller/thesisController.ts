import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import thesisService from '../services/thesisService.js';
import thesisSupervisorService from '../services/thesisSupervisorService.js';

const router: Router = express.Router();

// POST /thesis — create new thesis (student)
const create = asyncHandler(async (req: any, res: Response) => {
  const { title, topic, abstract, notes, supervisor1Id, supervisor2Id } = req.body;
  if (!title || typeof title !== 'string') {
    return res
      .status(400)
      .json({ success: false, message: 'title (string) is required' });
  }
  const result = await thesisService.createThesis(req.user.id, {
    title,
    topic,
    abstract,
    notes,
    supervisor1Id: supervisor1Id ? Number(supervisor1Id) : null,
    supervisor2Id: supervisor2Id ? Number(supervisor2Id) : null,
  });
  return res.status(201).json({ success: true, data: result });
});

// GET /thesis/my-thesis — get current student's thesis (optionally by thesisId query)
const getMyThesis = asyncHandler(async (req: any, res: Response) => {
  const thesisId = req.query.thesisId ? parseInt(req.query.thesisId as string) : undefined;
  const thesis = await thesisService.getMyThesis(req.user.id, thesisId);
  return res.status(200).json({ success: true, data: thesis });
});

// GET /thesis/my-theses — get all theses for current student
const getMyTheses = asyncHandler(async (req: any, res: Response) => {
  const theses = await thesisService.getMyTheses(req.user.id);
  return res.status(200).json({ success: true, data: theses });
});

// GET /thesis/lecturers — get list of available lecturers for thesis supervisors
const getLecturers = asyncHandler(async (req: any, res: Response) => {
  const lecturers = await thesisService.getAvailableLecturers();
  return res.status(200).json({ success: true, data: lecturers });
});

// DELETE /thesis/:id — delete draft thesis
const remove = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.deleteThesis(id, req.user.id);
  return res.status(200).json({ success: true, ...result });
});

// GET /thesis/my-students — get lecturer's supervised students
const getMyStudents = asyncHandler(async (req: any, res: Response) => {
  const students = await thesisSupervisorService.getMyStudents(req.user.id);
  return res.status(200).json({ success: true, data: students });
});

// PUT /thesis/:id — update thesis (student, DRAFT/REVISION only)
const update = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.updateThesis(id, req.user.id, req.body);
  return res.status(200).json({ success: true, data: result });
});

// POST /thesis/:id/submit — submit for review
const submit = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.submitForReview(id, req.user.id);
  return res
    .status(200)
    .json({ success: true, message: 'Thesis submitted for review', data: result });
});

// GET /thesis — list all theses (admin/lecturer)
const getAll = asyncHandler(async (req: any, res: Response) => {
  const { status, search, page, limit } = req.query;
  const result = await thesisService.getAllTheses({
    status: status as string,
    search: search as string,
    page: page ? parseInt(page as string) : undefined,
    limit: limit ? parseInt(limit as string) : undefined,
  });
  return res.status(200).json({ success: true, data: result });
});

// GET /thesis/:id — get thesis by id
const getById = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.getThesisById(id);
  return res.status(200).json({ success: true, data: result });
});

// PUT /thesis/:id/approve
const approve = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.approveThesis(id, req.user.id);
  return res
    .status(200)
    .json({ success: true, message: 'Thesis approved', data: result });
});

// PUT /thesis/:id/reject
const reject = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.rejectThesis(
    id,
    req.user.id,
    req.body.reason,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Thesis rejected', data: result });
});

// PUT /thesis/:id/revision
const revision = asyncHandler(async (req: any, res: Response) => {
  const id = parseInt(req.params.id);
  const result = await thesisService.requestRevision(
    id,
    req.user.id,
    req.body.reason,
  );
  return res
    .status(200)
    .json({ success: true, message: 'Revision requested', data: result });
});

// Literal routes first (before parameterized /:id)
router.get(
  '/lecturers',
  authenticateJWT,
  getLecturers,
);
router.post(
  '/',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  create,
);
router.get(
  '/my-theses',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getMyTheses,
);
router.get(
  '/my-thesis',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  getMyThesis,
);
router.get(
  '/my-students',
  authenticateJWT,
  requireRole('lecturer'),
  getMyStudents,
);
router.get(
  '/',
  authenticateJWT,
  requireRole('admin', 'lecturer'),
  getAll,
);

// Parameterized routes
router.put(
  '/:id',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  update,
);
router.delete(
  '/:id',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  remove,
);
router.post(
  '/:id/submit',
  authenticateJWT,
  requireRole('student', 'calon_mahasiswa'),
  submit,
);
router.get('/:id', authenticateJWT, getById);
router.put('/:id/approve', authenticateJWT, requireRole('admin'), approve);
router.put('/:id/reject', authenticateJWT, requireRole('admin'), reject);
router.put('/:id/revision', authenticateJWT, requireRole('admin'), revision);

export default router;
