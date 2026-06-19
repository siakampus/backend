import express, { Request, Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';

const router: Router = express.Router();

// ============================================================
// All sign-up / sign-in / sign-out are now handled by BetterAuth
// at /api/auth/*. This controller only exposes profile and
// role-guard test routes.
// ============================================================

// Profile route — returns the authenticated user's basic info
const getProfile = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    data: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

const studentOnlyRoute = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Student-only route accessed',
  });
});

const lecturerOnlyRoute = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Lecturer-only route accessed',
  });
});

const studentOrLecturerRoute = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Student or lecturer route accessed',
  });
});

const refreshTokenRoute = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
  });
});

// No more legacy register/login/verify/logout routes on this router.
// BetterAuth handles all of those at /api/auth/*.

export {
  getProfile,
  studentOnlyRoute,
  lecturerOnlyRoute,
  studentOrLecturerRoute,
  refreshTokenRoute as refreshToken,
};

export default router;
