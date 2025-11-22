import express from 'express';
import adminLockService from '../services/adminLockService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

router.post(
  '/lock',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { ids } = req.body;

    const result = await adminLockService.lockRegistrations(ids, req.user);

    res.status(200).json(result);
  })
);

export default router;

