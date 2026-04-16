import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { Request, Response, NextFunction } from 'express';
import {
  sendVerificationEmail,
  isValidEmail,
} from '../services/emailService.js';
import prisma from '../utils/prisma.js';
import { BillName } from '../enums/BillName.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';
import { auth } from '../lib/auth.js';
import { fromNodeHeaders } from 'better-auth/node';

// JWT secret for token operations
const JWT_SECRET = process.env.BETTER_AUTH_SECRET;

// Updated registration function with email verification
export async function register({
  email,
  password,
  role = 'guest',
  verificationCode,
  userData,
}: {
  email: string;
  password: string;
  role?: string;
  verificationCode?: string;
  userData?: any;
}): Promise<any> {
  try {
    // Validate role
    const validRoles = ['student', 'lecturer', 'guest', 'calon_mahasiswa'];
    if (!validRoles.includes(role)) {
      throw new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
    }

    // Check if email is verified
    const pendingRegistration = await prisma.pendingRegistration.findUnique({
      where: { email },
    });

    if (!pendingRegistration) {
      throw new Error(
        'Email verification required. Please request verification code first.',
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
      throw new Error(
        'User with this email already exists. Please login instead or reset your password if needed.',
      );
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

    // Create Registration record first
    const registration = await prisma.registration.create({
      data: {
        userId: user.id,
        status: 'pending',
        isLocked: false,
      },
    });

    // Create RegistrationData if userData is provided
    let registrationData = null;
    if (userData && Object.keys(userData).length > 0) {
      registrationData = await prisma.registrationData.create({
        data: {
          userId: user.id,
          registrationId: registration.id,
          fullName: userData.fullName || '',
          nik: userData.nik ?? null,
          birthPlace: userData.placeOfBirth ?? null,
          dateOfBirth: userData.dateOfBirth
            ? new Date(userData.dateOfBirth)
            : null,
          gender: userData.gender ?? null,
          motherName: userData.motherName ?? null,
          nationality: userData.nationality ?? null,
          academicTitle: userData.academicTitle ?? null,
          lastDiplomaName: userData.lastDiplomaName ?? null,
          phoneNumber: userData.phoneNumber ?? null,
          whatsappNumber: userData.whatsappNumber ?? null,
          telegramNumber: userData.telegramNumber ?? null,
          telegramUsername: userData.telegramUsername ?? null,
          lineNumber: userData.lineNumber ?? null,
          lineId: userData.lineId ?? null,
          checkDisclaimer: userData.checkDisclaimer ?? null,
          createdBy: user.id,
          updatedBy: user.id,
          recordStatus: 'active',
        },
      });
    }

    // Create Student table record if user is registered as a student
    if (role === 'student') {
      await prisma.student.create({
        data: {
          studentDate: Math.floor(Date.now() / 1000), // Unix timestamp
          studentDataId: user.id.toString(),
          createdBy: user.id,
          updatedBy: user.id,
          recordStatus: 'active',
        },
      });
    }

    // Create a registration payment bill for guest users
    if (role === 'guest') {
      await prisma.bill.create({
        data: {
          name: BillName.REGISTRATION_PAYMENT,
          status: PaymentStatus.UNPAID,
          userId: user.id,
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
  } catch (error: any) {
    throw new Error(`Registration failed: ${error.message}`);
  }
}

// Custom login function with JWT
export async function login({
  email,
  password,
}: {
  email: string;
  password: string;
}): Promise<any> {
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

    // Generate JWT token
    const token = jwt.sign(tokenPayload, JWT_SECRET!, {
      expiresIn: '24h',
    });

    // Calculate token expiration timestamp
    const expirationTime = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Return user data with token
    const { password: _, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword,
      token,
      expiresIn: '24h',
      expiresAt: expirationTime.toISOString(),
      tokenValidFor: '24 hours',
      message: 'Login successful',
    };
  } catch (error: any) {
    throw new Error(`Login failed: ${error.message}`);
  }
}

// ============================================================
// JWT Authentication Middleware — BetterAuth implementation
// ============================================================
// Uses BetterAuth's session check (cookie OR Bearer token via the
// bearer plugin).  After session verification the middleware bridges
// to the business `users` table via email so that req.user.id is always
// an integer, keeping all existing controllers unchanged.
// ============================================================
export async function authenticateJWT(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<any> {
  // 1. Verify session through BetterAuth (supports both cookie & Bearer token)
  let session: Awaited<ReturnType<typeof auth.api.getSession>> | null = null;
  try {
    session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
  } catch {
    // getSession throws on invalid token format — treat as unauthenticated
  }

  if (!session?.user) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // 2. Bridge: look up the business user by email (integer ID world)
  const businessUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      email: true,
      role: true,
      recordStatus: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!businessUser) {
    return res.status(401).json({ error: 'User not found' });
  }

  if (businessUser.recordStatus !== 'active') {
    return res.status(401).json({ error: 'Account is not active' });
  }

  // 3. Populate req.user exactly as before — all controllers continue working
  (req as any).user = businessUser;
  (req as any).session = session;

  next();
}

// Role-based Authorization Middleware
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!(req as any).user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const userRole = (req as any).user.role;

    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: userRole,
      });
      return;
    }

    next();
  };
}

// Specific role middleware functions
export const requireStudent = requireRole('student', 'calon_mahasiswa');
export const requireLecturer = requireRole('lecturer');
export const requireStudentOrLecturer = requireRole(
  'student',
  'lecturer',
  'calon_mahasiswa',
);
export const requireGuest = requireRole('guest');
export const requireCalonMahasiswa = requireRole('calon_mahasiswa');
export const requireStudentOrCalonMahasiswa = requireRole(
  'student',
  'calon_mahasiswa',
);

// Admin check (if you have admin role)
export const requireAdmin = requireRole('admin');

// Email verification functions
export async function requestEmailVerification({
  email,
}: {
  email: string;
}): Promise<any> {
  try {
    // Validate email format
    if (!isValidEmail(email)) {
      throw new Error('Invalid email format');
    }

    // Check if email already exists in users table
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const expirationTimeMinutes = 15;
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

    // Send verification code via email
    const emailResult = await sendVerificationEmail(email, verificationCode);

    return {
      message: existingUser
        ? 'Kode Verifikasi sudah dikirim ke email yang sudah terdaftar, Cek Inbox atau Spam Anda.'
        : 'Kode Verifikasi sudah dikirim, Cek Inbox atau Spam Anda.',
      emailSent: emailResult.success,
      expiresIn: `${expirationTimeMinutes} minutes`,
      expiresAt: codeExpiresAt.toISOString(),
      otpCode:
        process.env.NODE_ENV === 'development' ? verificationCode : undefined,
      note:
        process.env.NODE_ENV === 'development'
          ? `Development mode: OTP code provided. Expires in ${expirationTimeMinutes} minutes. Preview URL: ${emailResult.previewUrl}`
          : `Verification code sent to your email. Valid for ${expirationTimeMinutes} minutes.`,
      isExistingUser: !!existingUser,
    };
  } catch (error: any) {
    throw new Error(`Email verification request failed: ${error.message}`);
  }
}

export async function verifyEmailCode({
  email,
  code,
}: {
  email: string;
  code: string;
}): Promise<any> {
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

    return {
      message: 'Email verified successfully',
      success: true,
      verifiedAt: new Date().toISOString(),
    };
  } catch (error: any) {
    throw new Error(`Email verification failed: ${error.message}`);
  }
}
