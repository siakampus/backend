import express from 'express';
import studentRegistrationResultService from '../services/studentRegistrationResultService.js';
import { authenticateJWT } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.get(
  '/result',
  authenticateJWT,
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const result = await studentRegistrationResultService.getRegistrationResult(userId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found for this user',
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  })
);

export default router;
