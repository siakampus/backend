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
