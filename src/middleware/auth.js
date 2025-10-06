import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '../../generated/prisma/index.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  userSchema: {
    email: { type: 'string', required: true, unique: true },
    password: { type: 'string', required: true },
    role: { type: 'string', required: false },
    created_by: { type: 'number', required: false },
    updated_by: { type: 'number', required: false },
    record_status: { type: 'string', required: false },
    email_token: { type: 'number', required: false },
  },
  hashingAlgorithm: 'bcrypt',
  plugins: [jwt()],
});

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
    const validRoles = ['student', 'lecturer'];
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

// Custom login function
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

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    throw new Error(`Login failed: ${error.message}`);
  }
}

export async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const user = await auth.verifyToken(token);
    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.user = user;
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
