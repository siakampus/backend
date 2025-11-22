import express from 'express';
import validationService from '../services/validationService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

router.post(
  '/validate',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { ids } = req.body;

    if (!ids) {
      return res.status(400).json({
        error: 'Missing required field: ids',
      });
    }

    const result = await validationService.validateRegistrations(ids);

    res.json(result);
  })
);

export default router;

