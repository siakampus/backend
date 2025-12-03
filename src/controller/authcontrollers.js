import jsonwebtoken from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import authService from '../services/authService.js';
import {
  validateRegistrationInput,
  validateEmail,
  ValidationError,
  UnauthorizedError,
  ConflictError,
} from '../utils/validation.js';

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

async function verifyCode(req, res) {
  const { email, code } = req.body;
  try {
    const result = await verifyEmailCode({ email, code });
    res.status(200).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

// Standard registration endpoint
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

// Authentication endpoint
async function loginUser(req, res) {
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

// Export individual functions
export {
  getProfile,
  studentOnlyRoute,
  lecturerOnlyRoute,
  studentOrLecturerRoute,
  refreshToken,
};
