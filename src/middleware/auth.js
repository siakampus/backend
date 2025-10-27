import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import crypto from 'crypto';
import {
  sendVerificationEmail,
  isValidEmail,
} from '../services/emailService.js';

export async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('JWT Authentication Error:', error);
    return res.status(401).json({ error: 'Token verification failed' });
  }
}

export async function requestEmailVerification({ email }) {
  try {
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

    // TODO: Send verification code via email
    console.log(`Verification code for ${email}: ${verificationCode}`);

    return {
      message: 'Verification code sent to your email',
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

    await prisma.pendingRegistration.update({
      where: { email },
      data: { isVerified: true },
    });

    return { message: 'Email verified successfully' };
  } catch (error) {
    throw new Error(`Email verification failed: ${error.message}`);
  }
}
