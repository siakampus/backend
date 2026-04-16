import express, { Request, Response, Router } from 'express';
import authService from '../services/authService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import captchaService from '../services/captchaService.js';

const router: Router = express.Router();

interface RegisterRequestBody {
  email: string;
  password: string;
  admissionPathId: number;
  captchaToken?: string;
}

interface VerifyEmailRequestBody {
  email: string;
  verificationCode: string;
}

interface LoginRequestBody {
  email: string;
  password: string;
  captchaToken?: string;
}

const register = asyncHandler(async (req: any, res: Response) => {
  const { email, password, admissionPathId, captchaToken } =
    req.body as RegisterRequestBody;

  // Verify CAPTCHA if token provided
  if (captchaToken) {
    const captchaVerifyResponse =
      await captchaService.verifyToken(captchaToken);
    if (!captchaVerifyResponse.success) {
      return res.status(400).json('Invalid captcha');
    }
  }

  const isRegistered = await authService.isEmailRegistered(email);
  if (isRegistered) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  return res
    .status(201)
    .json({ message: 'Registration initiated. Please verify your email.' });
});

const verifyEmail = asyncHandler(async (req: any, res: Response) => {
  const { email, verificationCode } = req.body as VerifyEmailRequestBody;

  if (!email || !verificationCode) {
    return res.status(400).json({
      message: 'Email and verification code are required',
    });
  }

  const result = await authService.verifyEmailToken(email, verificationCode);
  return res.status(200).json(result);
});

const login = asyncHandler(async (req: any, res: Response) => {
  const { email, password, captchaToken } = req.body as LoginRequestBody;

  // Verify CAPTCHA if token provided
  if (captchaToken) {
    const captchaVerifyResponse =
      await captchaService.verifyToken(captchaToken);
    if (!captchaVerifyResponse.success) {
      return res.status(400).json('Invalid captcha');
    }
  }

  const result = await authService.authenticateUser(email, password);
  return res.status(200).json(result);
});

const logout = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    message: 'Logout successful',
  });
});

// Profile and auth routes
const getProfile = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  // User is already authenticated, return profile from JWT token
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

router.post('/register', register);

router.post('/verify-email', verifyEmail);

router.post('/login', login);

router.post('/logout', authenticateJWT, logout);

export {
  getProfile,
  studentOnlyRoute,
  lecturerOnlyRoute,
  studentOrLecturerRoute,
  refreshTokenRoute as refreshToken,
};

export default router;
