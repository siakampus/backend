<<<<<<< HEAD
import express from 'express';
import jwt from 'jsonwebtoken';
import {
  requestEmailVerification,
  verifyEmailCode,
} from '../middleware/emailVerification.js';
import authService from '../services/authService.js';
import captchaService from '../services/captchaService.js';
import {
  validateRegistrationInput,
  validateEmail,
  ValidationError,
  UnauthorizedError,
  ConflictError,
} from '../utils/validation.js';

const router = express.Router();

/**
 * @swagger
 * /auth/request-verification:
 *   post:
 *     summary: Request email verification code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Verification code sent successfully
 *       400:
 *         description: Bad request
 */
async function requestVerification(req, res) {
  const { email } = req.body;
  try {
    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    const result = await requestEmailVerification({ email });
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/verify-code:
 *   post:
 *     summary: Verify email verification code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - code
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               code:
 *                 type: string
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Bad request
 */
async function verifyCode(req, res) {
  const { email, code } = req.body;
  try {
    const result = await verifyEmailCode({ email, code });
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - token
 *               - password
 *               - confirmPassword
 *               - fullName
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address (must match PendingRegistration)
 *               token:
 *                 type: string
 *                 description: Verification code from PendingRegistration.verificationCode
 *               password:
 *                 type: string
 *                 minLength: 8
 *               confirmPassword:
 *                 type: string
 *               nationality:
 *                 type: string
 *               nik:
 *                 type: string
 *               fullName:
 *                 type: string
 *               academicTitle:
 *                 type: string
 *               lastDiplomaName:
 *                 type: string
 *               placeOfBirth:
 *                 type: string
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *               motherName:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               whatsappNumber:
 *                 type: string
 *               telegramNumber:
 *                 type: string
 *               telegramUsername:
 *                 type: string
 *               lineNumber:
 *                 type: string
 *               lineId:
 *                 type: string
 *               checkDisclaimer:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Invalid email, token, or verification expired/not verified
 *       409:
 *         description: Email already registered
 *       500:
 *         description: Internal server error
 */
async function registerUser(req, res) {
  try {
    const {
      email,
      token,
      password,
      confirmPassword,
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
    } = req.body;

    validateRegistrationInput({
      email,
      token,
      password,
      confirmPassword,
      fullName,
    });

    await authService.verifyEmailToken(email, token);

    const isEmailTaken = await authService.isEmailRegistered(email);
    if (isEmailTaken) {
      throw new ConflictError('Email is already registered');
    }

    const hashedPassword = await authService.hashPassword(password);

    const result = await authService.createUser({
      email,
      hashedPassword,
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
    });

    return res.status(201).json({
      message: 'User registration successful',
      data: result,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({
        error: 'Validation error',
        message: error.message,
      });
    }

    if (error instanceof UnauthorizedError) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: error.message,
      });
    }

    if (error instanceof ConflictError) {
      return res.status(409).json({
        error: 'Conflict',
        message: error.message,
      });
    }

    console.error('User registration error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred during registration',
    });
  }
}

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - captchaToken
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               captchaToken:
 *                 type: string
 *                 description: Cloudflare Turnstile CAPTCHA token
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Bad request (e.g., CAPTCHA verification failed)
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
async function loginUser(req, res) {
  try {
    const { email, password, captchaToken } = req.body;

    await captchaService.verifyToken(captchaToken);

    const user = await authService.authenticateUser(email, password);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(200).json({
      message: 'Login successful',
      user,
      token,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: error.message,
      });
    }

    if (error.message.includes('CAPTCHA')) {
      return res.status(400).json({
        error: 'Bad request',
        message: error.message,
      });
    }

    console.error('Login error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
    return res.status(500).json({
      error: 'Internal server error',
      message: 'An unexpected error occurred during login',
    });
  }
}

router.post('/request-verification', requestVerification);
router.post('/verify-code', verifyCode);
router.post('/register', registerUser);
router.post('/login', loginUser);

export default router;
=======
import express from 'express';
import jsonwebtoken from 'jsonwebtoken';
import { PrismaClient } from '../../generated/prisma/index.js';
import {
  authenticateJWT,
  requireStudent,
  requireLecturer,
  requireStudentOrLecturer,
} from '../middleware/auth.js';
import { testEmailConnection } from '../services/emailService.js';

const router = express.Router();
const prisma = new PrismaClient();

// Protected route examples
async function getProfile(req, res) {
  try {
    res.json({
      user: req.user,
      message: 'Profile retrieved successfully',
    });
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ error: 'Failed to retrieve profile' });
  }
}

async function studentOnlyRoute(req, res) {
  res.json({
    message: 'Welcome student! This is a student-only route.',
    user: req.user,
  });
}

async function lecturerOnlyRoute(req, res) {
  res.json({
    message: 'Welcome lecturer! This is a lecturer-only route.',
    user: req.user,
  });
}

async function studentOrLecturerRoute(req, res) {
  res.json({
    message: `Welcome ${req.user.role}! This route is accessible by students and lecturers.`,
    user: req.user,
  });
}

async function refreshToken(req, res) {
  try {
    const user = req.user;

    const jwtSecret = process.env.BETTER_AUTH_SECRET;
    const token = jsonwebtoken.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Token refreshed successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Refresh Token Error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
}

async function testEmail(req, res) {
  try {
    const isConnected = await testEmailConnection();
    res.status(200).json({
      success: isConnected,
      message: isConnected
        ? 'SMTP connection successful'
        : 'SMTP connection failed',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

// Route definitions
router.get('/profile', authenticateJWT, getProfile);
router.get('/student-only', authenticateJWT, requireStudent, studentOnlyRoute);
router.get(
  '/lecturer-only',
  authenticateJWT,
  requireLecturer,
  lecturerOnlyRoute
);
router.get(
  '/student-or-lecturer',
  authenticateJWT,
  requireStudentOrLecturer,
  studentOrLecturerRoute
);
router.post('/refresh-token', authenticateJWT, refreshToken);
router.get('/test-email', testEmail);

export default router;
>>>>>>> mainfeature/login-register
