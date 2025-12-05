import express from 'express';
import studentRegistrationResultService from '../services/studentRegistrationResultService.js';
import { authenticateJWT } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Function to get student registration result
export const getStudentRegistrationResult = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await studentRegistrationResultService.getRegistrationResult(
    userId
  );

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
});

router.get('/result', authenticateJWT, getStudentRegistrationResult);

export default router;
