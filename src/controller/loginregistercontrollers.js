import express from 'express';
import { PrismaClient } from '../../generated/prisma/index.js';
import { auth, isUniversityEmail } from '../../config.js';
import { login, authenticateJWT, register } from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

/**
 * @swagger
 * /auth/request-verification:
 *   post:
 *     summary: Request email verification code
 *     tags: [Login & Register]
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
    console.log(`BetterAuth OTP: Requesting verification for ${email}`);

    // Use BetterAuth directly
    const result = await auth.api.sendOtp({
      body: {
        email,
        type: 'email-verification',
      },
    });

    res.status(200).json({
      message: 'Verification OTP sent successfully',
      success: true,
      note: 'Using BetterAuth EmailOTP plugin directly',
    });
  } catch (error) {
    console.error('BetterAuth OTP error:', error);
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/verify-code:
 *   post:
 *     summary: Verify email verification code
 *     tags: [Login & Register]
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
    console.log(`BetterAuth OTP: Verifying code for ${email}`);

    // Use BetterAuth directly
    const result = await auth.api.verifyOtp({
      body: {
        email,
        otp: code,
        type: 'email-verification',
      },
    });

    if (result.success) {
      // Mark in pending registration for compatibility
      await prisma.pendingRegistration.update({
        where: { email },
        data: { isVerified: true },
      });

      res.status(200).json({
        message: 'Email verified successfully',
        verified: true,
        note: 'Verified using BetterAuth EmailOTP plugin directly',
      });
    } else {
      throw new Error('Invalid or expired verification code');
    }
  } catch (error) {
    console.error('BetterAuth OTP verification error:', error);
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/register-guest:
 *   post:
 *     summary: Register a guest user
 *     tags: [Login & Register]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - verificationCode
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               verificationCode:
 *                 type: string
 *               userData:
 *                 type: object
 *     responses:
 *       201:
 *         description: Guest user registered successfully
 *       400:
 *         description: Bad request
 */
async function registerGuestUser(req, res) {
  const { email, password, verificationCode, userData } = req.body;

  try {
    const result = await register({
      email,
      password,
      role: 'guest',
      verificationCode,
      userData,
    });

    res.status(201).json({
      message:
        'Guest account created successfully! You can now verify your student status.',
      user: result.user,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Login & Register]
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
 *               token:
 *                 type: string
 *               password:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *               fullName:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error
 */
async function registerUser(req, res) {
  const { email, token, password, confirmPassword, fullName } = req.body;

  try {
    const result = await register({
      email,
      password,
      role: 'guest', // Default role
      verificationCode: token,
      userData: { fullName },
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: result.user,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Login & Register]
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
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
async function loginUser(req, res) {
  const { email, password } = req.body;
  try {
    const result = await login({ email, password });
    res.status(200).json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/request-student-verification:
 *   post:
 *     summary: Request student verification with university email
 *     tags: [Login & Register]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - universityEmail
 *             properties:
 *               universityEmail:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Verification code sent to university email
 *       400:
 *         description: Bad request or invalid university email
 */
async function requestStudentVerification(req, res) {
  const { universityEmail } = req.body;
  const userId = req.user.id;

  try {
    if (!universityEmail || typeof universityEmail !== 'string') {
      return res.status(400).json({
        error: 'University email is required',
      });
    }

    // Validate university email domain
    if (!isUniversityEmail(universityEmail)) {
      throw new Error(
        'Please use your university email address (e.g., student@university.edu)'
      );
    }

    // Check if student email is already verified
    const existingUser = await prisma.user.findFirst({
      where: {
        email: universityEmail,
        role: 'student',
      },
    });

    if (existingUser) {
      throw new Error('University email is already registered as a student');
    }

    // Use BetterAuth directly for student verification
    const result = await auth.api.sendOtp({
      body: {
        email: universityEmail,
        type: 'email-verification',
      },
    });

    console.log(
      `Student verification OTP sent via BetterAuth to ${universityEmail}`
    );

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your university email',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/verify-student:
 *   post:
 *     summary: Verify student status with OTP from university email
 *     tags: [Login & Register]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - universityEmail
 *               - verificationCode
 *             properties:
 *               universityEmail:
 *                 type: string
 *                 format: email
 *               verificationCode:
 *                 type: string
 *     responses:
 *       200:
 *         description: Student verification successful
 *       400:
 *         description: Bad request or invalid verification code
 */
async function verifyStudent(req, res) {
  const { universityEmail, verificationCode } = req.body;
  const userId = req.user.id;

  try {
    if (!universityEmail || !verificationCode) {
      return res.status(400).json({
        error: 'University email and verification code are required',
      });
    }

    // Use BetterAuth directly to verify OTP
    const result = await auth.api.verifyOtp({
      body: {
        email: universityEmail,
        otp: verificationCode,
        type: 'email-verification',
      },
    });

    if (!result.success) {
      throw new Error('Invalid or expired verification code');
    }

    // Mark verification as completed in our system for compatibility
    await prisma.pendingRegistration.upsert({
      where: { email: universityEmail },
      update: { isVerified: true },
      create: {
        email: universityEmail,
        verificationCode: verificationCode,
        codeExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        isVerified: true,
      },
    });

    // Update user role to student
    await prisma.user.update({
      where: { id: userId },
      data: {
        role: 'student',
      },
    });

    res.status(200).json({
      success: true,
      message:
        'University email verified successfully! You are now verified as a student.',
      verified: true,
      userRole: 'student',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Route definitions
router.post('/request-verification', requestVerification);
router.post('/verify-code', verifyCode);
router.post('/register-guest', registerGuestUser);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post(
  '/request-student-verification',
  authenticateJWT,
  requestStudentVerification
);
router.post('/verify-student', authenticateJWT, verifyStudent);

export default router;
