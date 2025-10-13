import express from 'express';
import jsonwebtoken from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { PrismaClient } from '../../generated/prisma/index.js';
import {
  login,
  authenticateJWT,
  requireStudent,
  requireLecturer,
  requireStudentOrLecturer,
  register,
  requestEmailVerification,
  verifyEmailCode,
} from '../middleware/auth.js';
import { testEmailConnection } from '../services/emailService.js';

const router = express.Router();
const prisma = new PrismaClient();

// Email verification endpoints
async function requestVerification(req, res) {
  const { email } = req.body;
  try {
    const result = await requestEmailVerification({ email });
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function verifyCode(req, res) {
  const { email, code } = req.body;
  try {
    const result = await verifyEmailCode({ email, code });
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Guest registration endpoint (simplified - using the basic register function with guest role)
async function registerGuestUser(req, res) {
  const {
    email,
    password,
    verificationCode,
    firstName,
    lastName,
    phoneNumber,
  } = req.body;
  try {
    // Use the basic register function with guest role
    const result = await register({
      email,
      password,
      role: 'guest',
      verificationCode,
      userData: { firstName, lastName, phoneNumber },
    });
    res.status(200).json({
      user: result,
      message:
        'Guest account created successfully! You can now verify your student status.',
      accountType: 'guest',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Standard registration endpoint
async function registerUser(req, res) {
  const { email, password, role, verificationCode, userData } = req.body;
  try {
    const user = await register({
      email,
      password,
      role,
      verificationCode,
      userData,
    });
    res.status(200).json({
      message: 'User registered successfully',
      user,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Student verification endpoints (placeholder implementations)
async function requestStudentVerificationEndpoint(req, res) {
  const { studentId, universityEmail, verificationMethod } = req.body;
  const userId = req.user.id;

  try {
    // Placeholder implementation - would need to implement in auth middleware
    res.status(501).json({
      error: 'Student verification not yet implemented',
      message: 'This feature is under development',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function verifyStudentEndpoint(req, res) {
  const { verificationCode } = req.body;
  const userId = req.user.id;

  try {
    // Placeholder implementation - would need to implement in auth middleware
    res.status(501).json({
      error: 'Student verification not yet implemented',
      message: 'This feature is under development',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Student profile completion endpoint (placeholder)
async function upgradeToStudentEndpoint(req, res) {
  const studentProfileData = req.body;
  const userId = req.user.id;

  try {
    // Placeholder implementation - would need to implement in auth middleware
    res.status(501).json({
      error: 'Student upgrade not yet implemented',
      message: 'This feature is under development',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Authentication endpoint
async function loginUser(req, res) {
  const { email, password } = req.body;
  try {
    const result = await login({ email, password });
    res.status(200).json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
}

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

    const jwtSecret =
      process.env.BETTER_AUTH_SECRET || '8SN0LwhSKGPGTTEs45AjvASkHYFiQW4V';
    const token = jsonwebtoken.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      {
        expiresIn: '24h',
      }
    );

    res.json({
      token,
      expiresIn: '24h',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Token Refresh Error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
}

// Student Registration Data endpoint
async function saveStudentRegistrationData(req, res) {
  try {
    const { sectionId } = req.params;
    const { fields } = req.body;
    const userId = req.user.id;

    // Validate required data
    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Fields object is required',
        message: 'Please provide a fields object with registration data',
      });
    }

    // Check if RegistrationData already exists for this user
    let registrationData = await prisma.registrationData.findUnique({
      where: { userId },
    });

    const updateData = {
      ...fields,
      updatedAt: new Date(),
      updatedBy: userId,
    };

    // Convert dateOfBirth string to Date if present
    if (fields.dateOfBirth) {
      updateData.dateOfBirth = new Date(fields.dateOfBirth);
    }

    if (registrationData) {
      // Update existing record (partial update)
      registrationData = await prisma.registrationData.update({
        where: { userId },
        data: updateData,
      });
    } else {
      // Create new record
      registrationData = await prisma.registrationData.create({
        data: {
          userId,
          ...updateData,
          createdBy: userId,
        },
      });
    }

    res.status(200).json({
      message: 'Student registration data saved successfully.',
      sectionId: parseInt(sectionId),
      data: registrationData,
    });
  } catch (error) {
    console.error('Save Registration Data Error:', error);

    // Handle Prisma validation errors
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'Registration data already exists for this user',
        message: 'Use PUT method to update existing registration data',
      });
    }

    res.status(500).json({
      error: 'Failed to save registration data',
      message: error.message,
    });
  }
}

// Get Student Registration Data endpoint
async function getStudentRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    const registrationData = await prisma.registrationData.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, email: true, role: true },
        },
      },
    });

    if (!registrationData) {
      return res.status(404).json({
        message: 'No registration data found for this user',
        data: null,
      });
    }

    res.status(200).json({
      message: 'Registration data retrieved successfully',
      data: registrationData,
    });
  } catch (error) {
    console.error('Get Registration Data Error:', error);
    res.status(500).json({
      error: 'Failed to retrieve registration data',
      message: error.message,
    });
  }
}

// Route definitions
router.post('/request-verification', requestVerification);
router.post('/verify-code', verifyCode);
router.post('/register-guest', registerGuestUser);
router.post('/register', registerUser);
router.post('/login', loginUser);

// Student verification routes (require authentication) - placeholders
router.post(
  '/request-student-verification',
  authenticateJWT,
  requestStudentVerificationEndpoint
);
router.post('/verify-student', authenticateJWT, verifyStudentEndpoint);
router.post('/upgrade-to-student', authenticateJWT, upgradeToStudentEndpoint);

// Student Registration Data routes
router.post(
  '/student-registration/section/:sectionId',
  authenticateJWT,
  saveStudentRegistrationData
);
router.get(
  '/student-registration/data',
  authenticateJWT,
  getStudentRegistrationData
);

// Protected routes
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

// Test email connection endpoint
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

router.get('/test-email', testEmail);

export default router;
