import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import crypto from 'crypto';

export async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // The decoded token is the user payload
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token verification failed' });
  }
}

// Email verification functions
export async function requestEmailVerification({ email }) {
  try {
    // Check if email already exists in users table
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error('Email already registered');
    }

    // Generate 6-digit verification code
    const verificationCode = crypto.randomInt(100000, 999999).toString();

    // Set expiration time (15 minutes from now)
    const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Store or update pending registration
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

    // TODO: Send verification code via email
    // For now, we'll return it in response (for development)
    console.log(`Verification code for ${email}: ${verificationCode}`);

    return {
      message: 'Verification code sent to your email',
      // Remove this in production - only for development
      verificationCode:
        process.env.NODE_ENV === 'development' ? verificationCode : undefined,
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

    // Mark as verified
    await prisma.pendingRegistration.update({
      where: { email },
      data: { isVerified: true },
    });

    return { message: 'Email verified successfully' };
  } catch (error) {
    throw new Error(`Email verification failed: ${error.message}`);
  }
}
