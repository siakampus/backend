import express, { Request, Response, Router } from 'express';
import authService from '../services/authService.js';
import captchaService from '../services/captchaService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { sendVerificationEmail } from '../services/emailService.js';
import { auth } from '../lib/auth.js';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';

const router: Router = express.Router();

interface LoginRegisterRequest {
  email: string;
  password: string;
  admissionPathId?: number;
  captchaToken?: string;
}

interface VerifyCodeRequest {
  email: string;
  code: string;
}

// ============================================================
// LEGACY routes — kept for backward compatibility with existing
// users whose passwords live in the business `users` table.
// New users should use the BetterAuth endpoints:
//   POST /api/auth/sign-up/email
//   POST /api/auth/sign-in/email
//   POST /api/auth/sign-out
//   GET  /api/auth/session
// ============================================================

const login = asyncHandler(async (req: any, res: Response) => {
  const { email, password, captchaToken } = req.body as LoginRegisterRequest;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  if (captchaToken) {
    const captchaVerifyResponse =
      await captchaService.verifyToken(captchaToken);
    if (!captchaVerifyResponse.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid captcha',
      });
    }
  }

  const result = await authService.authenticateUser(email, password);
  return res.status(200).json({
    ...result,
    note: 'Legacy login. Prefer POST /api/auth/sign-in/email for new integrations.',
  });
});

const register = asyncHandler(async (req: any, res: Response) => {
  const { email, password, admissionPathId, captchaToken } =
    req.body as LoginRegisterRequest;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  if (captchaToken) {
    const captchaVerifyResponse =
      await captchaService.verifyToken(captchaToken);
    if (!captchaVerifyResponse.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid captcha',
      });
    }
  }

  const isRegistered = await authService.isEmailRegistered(email);
  if (isRegistered) {
    return res.status(400).json({
      success: false,
      message: 'Email already registered',
    });
  }

  await authService.ensureEmailVerified(email);
  const hashedPassword = await authService.hashPassword(password);

  const result = await authService.createUser({
    email,
    hashedPassword,
  });

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    ...result,
  });
});

const requestVerification = asyncHandler(async (req: any, res: Response) => {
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

  const { verificationCode } =
    await authService.requestEmailVerification(email);
  await sendVerificationEmail(email, verificationCode);

  return res.status(200).json({
    success: true,
    message: 'Verification code sent',
  });
});

const verifyEmail = asyncHandler(async (req: any, res: Response) => {
  const { email, code } = req.body as VerifyCodeRequest;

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

const refreshToken = asyncHandler(async (req: any, res: Response) => {
  return res.status(200).json({
    success: true,
    message: 'Token refreshed',
  });
});

// Student verification routes
const requestStudentVerification = asyncHandler(
  async (req: any, res: Response) => {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    const { verificationCode } =
      await authService.requestEmailVerification(email);
    await sendVerificationEmail(email, verificationCode);

    return res.status(200).json({
      success: true,
      message: 'Student verification code sent to email',
    });
  },
);

const verifyStudent = asyncHandler(async (req: any, res: Response) => {
  const { email, code } = req.body as VerifyCodeRequest;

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

const upgradeToStudent = asyncHandler(async (req: any, res: Response) => {
  const _userId = req.user.id;

  return res.status(200).json({
    success: true,
    message: 'User upgraded to student successfully',
  });
});

// ============================================================
// BetterAuth session proxy — GET /auth/session
// Allows the frontend to check the current BetterAuth session
// without calling /api/auth/session directly.
// ============================================================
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

// ============================================================
// Forgot-password — POST /auth/forgot-password
// Proxies to BetterAuth's forgetPassword (requestPasswordReset)
// ============================================================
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

  // Determine where the user will land after clicking the reset link.
  // Falls back to FRONTEND_URL or BETTER_AUTH_URL + /reset-password.
  const defaultRedirect =
    (process.env.FRONTEND_URL ?? process.env.BETTER_AUTH_URL ?? 'http://localhost:3000') +
    '/reset-password';

  await auth.api.forgetPassword({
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

// ============================================================
// Reset-password — POST /auth/reset-password
// Proxies to BetterAuth's resetPassword
// ============================================================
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

router.post('/login', login);
router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/refresh-token', authenticateJWT, refreshToken);
router.get('/session', getSession);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Alias exports for named imports
export {
  register as registerUser,
  login as loginUser,
  verifyEmail as verifyCode,
  requestVerification,
  requestStudentVerification,
  verifyStudent,
  upgradeToStudent,
  forgotPassword,
  resetPassword,
};

export default router;
