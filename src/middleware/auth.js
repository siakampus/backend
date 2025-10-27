<<<<<<< HEAD
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
=======
import { PrismaClient } from '../../generated/prisma/index.js';
import bcrypt from 'bcrypt';
>>>>>>> mainfeature/login-register
import crypto from 'crypto';
import jsonwebtoken from 'jsonwebtoken';
import {
  sendVerificationEmail,
  isValidEmail,
} from '../services/emailService.js';

<<<<<<< HEAD
export async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
=======
const prisma = new PrismaClient();

// JWT secret for token operations
const JWT_SECRET = process.env.BETTER_AUTH_SECRET;
// Updated registration function with email verification
export async function register({
  email,
  password,
  role = 'student',
  verificationCode,
  userData,
}) {
  try {
    // Validate role
    const validRoles = ['student', 'lecturer', 'guest'];
    if (!validRoles.includes(role)) {
      throw new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
    }

    // Check if email is verified
    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pendingRegistration) {
      throw new Error(
        'Email verification required. Please request verification code first.'
      );
    }

    if (!pendingRegistration.isVerified) {
      // Verify the code if not already verified
      if (!verificationCode) {
        throw new Error('Verification code is required');
      }

      if (pendingRegistration.codeExpiresAt < new Date()) {
        throw new Error('Verification code has expired');
      }

      if (pendingRegistration.verificationCode !== verificationCode) {
        throw new Error('Invalid verification code');
      }

      // Mark as verified
      await prisma.pendingRegistration.update({
        where: { email },
        data: { isVerified: true },
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create the user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
        recordStatus: 'active',
      },
    });

    // If userData is provided, create RegistrationSett profile
    if (userData && Object.keys(userData).length > 0) {
      await prisma.registrationSett.create({
        data: {
          userId: user.id,
          status: 'pending',
          nik: userData.nik || '',
          fullName: userData.fullName || '',
          diplomaName: userData.diplomaName || '',
          gender: userData.gender || '',
          motherName: userData.motherName || '',
          nationality: userData.nationality || '',
          countryOfOrigin: userData.countryOfOrigin || '',
          email: email,
          phoneNumber: userData.phoneNumber || '',
          whatsappNumber: userData.whatsappNumber || '',
          ktpFilePath: userData.ktpFilePath || '',
          kkFilePath: userData.kkFilePath || '',
          programStudy: userData.programStudy || '',
          sim: userData.sim || 0,
          birthPlace: userData.birthPlace || '',
          dateOfBirth: userData.dateOfBirth || '',
          createdBy: user.id,
          updatedBy: user.id,
          recordStatus: 'active',
        },
      });
    }

    // Clean up pending registration
    await prisma.pendingRegistration.delete({
      where: { email },
    });

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    throw new Error(`Registration failed: ${error.message}`);
  }
}

// Custom login function with JWT
export async function login({ email, password }) {
  try {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Check if user is active
    if (user.recordStatus !== 'active') {
      throw new Error('Account is not active');
    }

    // Create JWT payload with user data and role
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      recordStatus: user.recordStatus,
    };

    // Generate JWT token using jsonwebtoken directly
    const token = jsonwebtoken.sign(tokenPayload, JWT_SECRET, {
      expiresIn: '24h',
    });

    // Return user data with token
    const { password: _, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword,
      token,
      expiresIn: '24h',
      message: 'Login successful',
    };
  } catch (error) {
    throw new Error(`Login failed: ${error.message}`);
  }
}

// JWT Authentication Middleware
export async function authenticateJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const token = authHeader.split(' ')[1];

    // Verify JWT token using jsonwebtoken
    const payload = jsonwebtoken.verify(token, JWT_SECRET);

    if (!payload) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Get fresh user data from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        role: true,
        recordStatus: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (user.recordStatus !== 'active') {
      return res.status(401).json({ error: 'Account is not active' });
    }

    // Add user data to request object
    req.user = user;
    req.token = payload;

>>>>>>> mainfeature/login-register
    next();
  } catch (error) {
    console.error('JWT Authentication Error:', error);
    return res.status(401).json({ error: 'Token verification failed' });
  }
}

<<<<<<< HEAD
export async function requestEmailVerification({ email }) {
  try {
=======
// Role-based Authorization Middleware
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRole = req.user.role;

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: userRole,
      });
    }

    next();
  };
}

// Specific role middleware functions
export const requireStudent = requireRole('student');
export const requireLecturer = requireRole('lecturer');
export const requireStudentOrLecturer = requireRole('student', 'lecturer');

// Admin check (if you have admin role)
export const requireAdmin = requireRole('admin');

// Email verification functions
export async function requestEmailVerification({ email }) {
  try {
    // Validate email format
    if (!isValidEmail(email)) {
      throw new Error('Invalid email format');
    }

    // Testing exception: Allow Gmail accounts for verification testing
    const isGmailForTesting =
      email.endsWith('@gmail.com') && process.env.NODE_ENV === 'development';

    if (isGmailForTesting) {
      console.log(
        `Testing mode: Allowing Gmail account ${email} for verification`
      );
    }

    // Check if email already exists in users table
>>>>>>> mainfeature/login-register
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('Email Sudah Ada');
    }

    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const pendingRegistration = await prisma.pendingRegistration.upsert({
      where: { email },
      update: {
        verificationCode,
        codeExpiresAt,
        isVerified: false,
      },
      create: {
        email,
        verificationCode,
        codeExpiresAt,
        isVerified: false,
      },
    });

<<<<<<< HEAD
    // TODO: Send verification code via email
    console.log(`Verification code for ${email}: ${verificationCode}`);

    return {
      message: 'Verification code sent to your email',
      verificationCode:
        process.env.NODE_ENV === 'development' ? verificationCode : undefined,
=======
    // Send verification code via email
    const emailResult = await sendVerificationEmail(email, verificationCode);

    return {
      message: 'Kode Verifikasi sudah dikirim, Cek Inbox atau Spam Anda.',
      emailSent: emailResult.success,
      // Only show preview URL in development
      previewUrl: emailResult.previewUrl,
>>>>>>> mainfeature/login-register
    };
  } catch (error) {
    throw new Error(`Email verification request failed: ${error.message}`);
  }
}

export async function verifyEmailCode({ email, code }) {
  try {
    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pendingRegistration) {
      throw new Error('No verification request found for this email');
    }

    if (pendingRegistration.codeExpiresAt < new Date()) {
      throw new Error('Verification code has expired');
    }

    if (pendingRegistration.verificationCode !== code) {
      throw new Error('Invalid verification code');
    }

    await prisma.pendingRegistration.update({
      where: { email },
      data: { isVerified: true },
    });

    return { message: 'Email verified successfully' };
  } catch (error) {
    throw new Error(`Email verification failed: ${error.message}`);
  }
}
