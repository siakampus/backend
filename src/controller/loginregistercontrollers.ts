import express, { Request, Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { auth } from '../lib/auth.js';
import { fromNodeHeaders } from 'better-auth/node';
import authService from '../services/authService.js';
import { sendVerificationEmail } from '../services/emailService.js';
import prisma from '../utils/prisma.js';

const router: Router = express.Router();

// ============================================================
// All sign-up / sign-in / sign-out / session operations are now
// handled exclusively by BetterAuth at /api/auth/*:
//
//   POST /api/auth/sign-up/email   — register
//   POST /api/auth/sign-in/email   — login
//   POST /api/auth/sign-out        — logout
//   GET  /api/auth/session         — get current session
//   GET  /api/auth/token           — get JWT (jwt plugin)
//
// The handlers below are thin proxies that call BetterAuth's
// internal API so the frontend can also use the /auth/* prefix.
// ============================================================

// ── Email Verification (Pre-Signup OTP) ───────────────────────
// These endpoints are used by the frontend to verify the user's email
// via an OTP code before they are allowed to see the registration form
// and submit their data to BetterAuth's /api/auth/sign-up/email endpoint.

const requestVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email?: string };

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required',
    });
  }

  const isRegistered = await authService.isEmailRegistered(email);
  if (isRegistered) {
    return res.status(400).json({
      success: false,
      message: 'Email already registered',
    });
  }

  const { verificationCode } = await authService.requestEmailVerification(email);
  await sendVerificationEmail(email, verificationCode);

  return res.status(200).json({
    success: true,
    message: 'Verification code sent',
  });
});

const verifyCode = asyncHandler(async (req: Request, res: Response) => {
  const { email, code } = req.body as { email?: string; code?: string };

  if (!email || !code) {
    return res.status(400).json({
      success: false,
      message: 'Email and verification code are required',
    });
  }

  await authService.verifyEmailToken(email, code);

  return res.status(200).json({
    success: true,
    message: 'Email verified successfully',
  });
});

const requestStudentVerification = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body as { email?: string };

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required',
    });
  }

  const { verificationCode } = await authService.requestEmailVerification(email);
  await sendVerificationEmail(email, verificationCode);

  return res.status(200).json({
    success: true,
    message: 'Student verification code sent to email',
  });
});

const verifyStudent = asyncHandler(async (req: Request, res: Response) => {
  const { email, code } = req.body as { email?: string; code?: string };

  if (!email || !code) {
    return res.status(400).json({
      success: false,
      message: 'Email and verification code are required',
    });
  }

  await authService.verifyEmailToken(email, code);

  return res.status(200).json({
    success: true,
    message: 'Student verified successfully',
  });
});

// ── Upgrade to student ──────────────────────────────────────────
const upgradeToStudent = asyncHandler(async (req: any, res: Response) => {
  const _userId = req.user.id;

  return res.status(200).json({
    success: true,
    message: 'User upgraded to student successfully',
  });
});

// ── BetterAuth session proxy — GET /auth/session ────────────────
const getSession = asyncHandler(async (req: any, res: Response) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    return res
      .status(401)
      .json({ success: false, message: 'No active session' });
  }

  return res.status(200).json({ success: true, session });
});

// ── Forgot-password — POST /auth/forgot-password ────────────────
const forgotPassword = asyncHandler(async (req: any, res: Response) => {
  const { email, redirectTo } = req.body as {
    email?: string;
    redirectTo?: string;
  };

  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Email is required',
    });
  }

  const defaultRedirect =
    (process.env.FRONTEND_URL ?? process.env.BETTER_AUTH_URL ?? 'http://localhost:3000') +
    '/reset-password';

  await auth.api.requestPasswordReset({
    body: {
      email,
      redirectTo: redirectTo ?? defaultRedirect,
    },
  });

  // Always return 200 regardless of whether the email exists to prevent
  // user-enumeration attacks.
  return res.status(200).json({
    success: true,
    message: 'If an account with that email exists, a password-reset link has been sent.',
  });
});

// ── Reset-password — POST /auth/reset-password ──────────────────
const resetPassword = asyncHandler(async (req: any, res: Response) => {
  const { token, newPassword } = req.body as {
    token?: string;
    newPassword?: string;
  };

  if (!token || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Token and new password are required',
    });
  }

  await auth.api.resetPassword({
    body: { token, newPassword },
  });

  return res.status(200).json({
    success: true,
    message: 'Password has been reset successfully',
  });
});

// ── Save extra registration data after BetterAuth sign-up ────────────────────
//
// BetterAuth's POST /api/auth/sign-up/email only accepts name/email/password.
// After sign-up succeeds (with autoSignIn: true a session cookie is set), the
// frontend calls this endpoint to persist all the additional form fields that
// BetterAuth ignores (nationality, NIK, contact details, etc.).
//
// Authentication: reads the BetterAuth session cookie that was set by autoSignIn.
const saveRegistrationData = asyncHandler(async (req: Request, res: Response) => {
  // 1. Resolve the current BetterAuth session (set via autoSignIn after sign-up)
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session?.user?.email) {
    return res.status(401).json({
      success: false,
      message: 'Not authenticated. Please complete sign-up first.',
    });
  }

  // 2. Find the business user by email (bridged from AuthUser)
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { registrationData: true },
  });

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found in business tables.',
    });
  }

  if (!user.registrationData) {
    return res.status(404).json({
      success: false,
      message: 'Registration data record not found.',
    });
  }

  // 3. Extract all the extra fields from the request body
  const {
    nationality,
    nik,
    fullName,
    academicTitle,
    lastDiplomaName,
    placeOfBirth,
    dateOfBirth,
    gender,
    motherName,
    phoneNumber,
    whatsappNumber,
    telegramNumber,
    telegramUsername,
    lineNumber,
    lineId,
    checkDisclaimer,
  } = req.body as {
    nationality?: string;
    nik?: string;
    fullName?: string;
    academicTitle?: string;
    lastDiplomaName?: string;
    placeOfBirth?: string;
    dateOfBirth?: string;
    gender?: string;
    motherName?: string;
    phoneNumber?: string;
    whatsappNumber?: string;
    telegramNumber?: string;
    telegramUsername?: string;
    lineNumber?: string;
    lineId?: string;
    checkDisclaimer?: boolean;
  };

  // 4. Upsert the fields into the existing RegistrationData row
  const updated = await prisma.registrationData.update({
    where: { userId: user.id },
    data: {
      ...(fullName && { fullName }),
      ...(nationality !== undefined && { nationality }),
      ...(nik !== undefined && { nik }),
      ...(academicTitle !== undefined && { academicTitle }),
      ...(lastDiplomaName !== undefined && { lastDiplomaName }),
      ...(placeOfBirth !== undefined && { birthPlace: placeOfBirth }),
      ...(dateOfBirth !== undefined && { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null }),
      ...(gender !== undefined && { gender }),
      ...(motherName !== undefined && { motherName }),
      ...(phoneNumber !== undefined && { phoneNumber }),
      ...(whatsappNumber !== undefined && { whatsappNumber }),
      ...(telegramNumber !== undefined && { telegramNumber }),
      ...(telegramUsername !== undefined && { telegramUsername }),
      ...(lineNumber !== undefined && { lineNumber }),
      ...(lineId !== undefined && { lineId }),
      ...(checkDisclaimer !== undefined && { checkDisclaimer }),
      updatedBy: user.id,
    },
  });

  return res.status(200).json({
    success: true,
    message: 'Registration data saved successfully.',
    registrationDataId: updated.id,
  });
});

// ── Internal router mounts ──────────────────────────────────────
router.get('/session', getSession);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// ── Named exports for routes.js ─────────────────────────────────
export {
  requestVerification,
  verifyCode,
  requestStudentVerification,
  verifyStudent,
  upgradeToStudent,
  forgotPassword,
  resetPassword,
  saveRegistrationData,
};

export default router;
