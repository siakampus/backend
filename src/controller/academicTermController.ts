import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import prisma from '../utils/prisma.js';

const router: Router = express.Router();

// ---------------------------------------------------------------------------
// GET /academic-terms/active
// Returns the currently active academic term (public — no auth required).
// ---------------------------------------------------------------------------
const getActiveTerm = asyncHandler(async (_req: any, res: Response) => {
  const term = await prisma.academicTerm.findFirst({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      isActive: true,
    },
  });

  if (!term) {
    return res.status(404).json({
      success: false,
      message: 'No active academic term found',
    });
  }

  return res.status(200).json({
    success: true,
    data: term,
  });
});

// ---------------------------------------------------------------------------
// GET /academic-terms
// Returns all academic terms (public).
// ---------------------------------------------------------------------------
const getAllTerms = asyncHandler(async (_req: any, res: Response) => {
  const terms = await prisma.academicTerm.findMany({
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      isActive: true,
    },
    orderBy: { startDate: 'desc' },
  });

  return res.status(200).json({
    success: true,
    data: terms,
  });
});

// Route bindings — public, no auth required
router.get('/active', getActiveTerm);
router.get('/', getAllTerms);

export default router;
