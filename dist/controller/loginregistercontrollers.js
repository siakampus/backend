import express from 'express';
import authService from '../services/authService.js';
import captchaService from '../services/captchaService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { sendVerificationEmail } from '../services/emailService.js';
import { auth } from '../lib/auth.js';
import { fromNodeHeaders } from 'better-auth/node';
const router = express.Router();
// ============================================================
// LEGACY routes — kept for backward compatibility with existing
// users whose passwords live in the business `users` table.
// New users should use the BetterAuth endpoints:
//   POST /api/auth/sign-up/email
//   POST /api/auth/sign-in/email
//   POST /api/auth/sign-out
//   GET  /api/auth/session
// ============================================================
const login = asyncHandler(async (req, res) => {
    const { email, password, captchaToken } = req.body;
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Email and password are required',
        });
    }
    if (captchaToken) {
        const captchaVerifyResponse = await captchaService.verifyToken(captchaToken);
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
const register = asyncHandler(async (req, res) => {
    const { email, password, admissionPathId, captchaToken } = req.body;
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Email and password are required',
        });
    }
    if (captchaToken) {
        const captchaVerifyResponse = await captchaService.verifyToken(captchaToken);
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
const requestVerification = asyncHandler(async (req, res) => {
    const { email } = req.body;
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
const verifyEmail = asyncHandler(async (req, res) => {
    const { email, code } = req.body;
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
const refreshToken = asyncHandler(async (req, res) => {
    return res.status(200).json({
        success: true,
        message: 'Token refreshed',
    });
});
// Student verification routes
const requestStudentVerification = asyncHandler(async (req, res) => {
    const { email } = req.body;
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
const verifyStudent = asyncHandler(async (req, res) => {
    const { email, code } = req.body;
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
const upgradeToStudent = asyncHandler(async (req, res) => {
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
const getSession = asyncHandler(async (req, res) => {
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
router.post('/login', login);
router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/refresh-token', authenticateJWT, refreshToken);
router.get('/session', getSession);
// Alias exports for named imports
export { register as registerUser, login as loginUser, verifyEmail as verifyCode, requestVerification, requestStudentVerification, verifyStudent, upgradeToStudent, };
export default router;
