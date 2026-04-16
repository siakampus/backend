import express from 'express';
import authService from '../services/authService.js';
import captchaService from '../services/captchaService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { sendVerificationEmail } from '../services/emailService.js';
const router = express.Router();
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
    return res.status(200).json(result);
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
    const verificationCode = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();
    await sendVerificationEmail(email, verificationCode);
    return res.status(201).json({
        success: true,
        message: 'Registration initiated. Verification code sent to email',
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
    const userData = {
        email,
    };
    const result = await authService.createUser(userData);
    return res.status(200).json(result);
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
    const verificationCode = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();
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
    const userId = req.user.id;
    return res.status(200).json({
        success: true,
        message: 'User upgraded to student successfully',
    });
});
router.post('/login', login);
router.post('/register', register);
router.post('/verify-email', verifyEmail);
router.post('/refresh-token', authenticateJWT, refreshToken);
// Alias exports for named imports
export { register as registerUser, login as loginUser, verifyEmail as verifyCode, register as requestVerification, requestStudentVerification, verifyStudent, upgradeToStudent, };
export default router;
