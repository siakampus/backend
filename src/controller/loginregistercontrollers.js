import jwt from 'jsonwebtoken';
import { PrismaClient } from '../../generated/prisma/index.js';
import { isUniversityEmail } from '../../config.js';
import {
  login,
  register,
  requestEmailVerification,
  verifyEmailCode,
} from '../middleware/auth.js';

const prisma = new PrismaClient();

async function requestVerification(req, res) {
  const { email } = req.body;
  try {
    const result = await requestEmailVerification({
      email,
    });

    res.status(200).json({
      message: result.message,
      emailSent: result.emailSent,
      otpCode: result.otpCode,
      note: result.note,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function verifyCode(req, res) {
  const { email, code } = req.body;
  try {
    const result = await verifyEmailCode({
      email,
      code,
    });

    res.status(200).json({
      message: result.message,
      verified: true,
      note: 'Email verification successful',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function registerUser(req, res) {
  const {
    email,
    token,
    password,
    confirmPassword,
    fullName,
    nationality,
    nik,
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

  try {
    const result = await register({
      email,
      password,
      role: 'calon_mahasiswa', // Prospective student role
      verificationCode: token,
      userData: {
        fullName,
        nationality,
        nik,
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
      },
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: result,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function loginUser(req, res) {
  const { email, password } = req.body;
  try {
    const result = await login({ email, password });
    res.status(200).json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
}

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

    // Use custom email verification for student verification
    const result = await requestEmailVerification({
      email: universityEmail,
    });

    console.log(`Student verification OTP sent to ${universityEmail}`);

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your university email',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

async function verifyStudent(req, res) {
  const { universityEmail, verificationCode } = req.body;
  const userId = req.user.id;

  try {
    if (!universityEmail || !verificationCode) {
      return res.status(400).json({
        error: 'University email and verification code are required',
      });
    }

    // Use custom email verification to verify OTP
    const result = await verifyEmailCode({
      email: universityEmail,
      code: verificationCode,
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
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        role: 'student',
      },
    });

    // Create Student table record if user becomes a student
    const existingStudent = await prisma.student.findFirst({
      where: {
        createdBy: userId,
        studentDataId: userId.toString(),
      },
    });

    if (!existingStudent) {
      await prisma.student.create({
        data: {
          studentDate: Math.floor(Date.now() / 1000), // Unix timestamp
          studentDataId: userId.toString(),
          createdBy: userId,
          updatedBy: userId,
          recordStatus: 'active',
        },
      });
    }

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

// TODO : check this, is it still used?
async function upgradeToStudent(req, res) {
  try {
    const userId = req.user.id;
    const {
      fullName,
      firstName,
      lastName,
      gender,
      placeOfBirth,
      dateOfBirth,
      phoneNumber,
      whatsappNumber,
      programStudy,
      faculty,
      academicYear,
      semester,
      nationality = 'Indonesian',
      currentAddress,
      city,
      province,
    } = req.body;

    // Validate required fields
    if (
      !fullName ||
      !firstName ||
      !lastName ||
      !gender ||
      !placeOfBirth ||
      !dateOfBirth ||
      !phoneNumber ||
      !programStudy
    ) {
      return res.status(400).json({
        error: 'Missing required fields',
      });
    }

    // Check if user exists and is a guest
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
      });
    }

    if (user.role !== 'guest') {
      return res.status(400).json({
        error: 'Only guest users can be upgraded to student',
      });
    }

    // Update user role to student
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        role: 'student',
        updatedAt: new Date(),
      },
    });

    // Create Student table record if user becomes a student
    const existingStudent = await prisma.student.findFirst({
      where: {
        createdBy: userId,
        studentDataId: userId.toString(),
      },
    });

    if (!existingStudent) {
      await prisma.student.create({
        data: {
          studentDate: Math.floor(Date.now() / 1000), // Unix timestamp
          studentDataId: userId.toString(),
          createdBy: userId,
          updatedBy: userId,
          recordStatus: 'active',
        },
      });
    }

    const registration = await prisma.registration.upsert({
      where: { userId },
      update: {
        status: 'active',
      },
      create: {
        userId,
        status: 'active',
      },
    });

    // Create or update registration data with the provided information
    const registrationData = await prisma.registrationData.upsert({
      where: { userId },
      update: {
        fullName,
        phoneNumber,
        whatsappNumber,
        faculty,
        program: programStudy,
        academicYear,
        semester,
        nationality,
        address: currentAddress,
        city,
        province,
        birthPlace: placeOfBirth,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        updatedAt: new Date(),
        updatedBy: userId,
      },
      create: {
        userId,
        registrationId: registration.id,
        fullName,
        phoneNumber,
        whatsappNumber,
        faculty,
        program: programStudy,
        academicYear,
        semester,
        nationality,
        address: currentAddress,
        city,
        province,
        birthPlace: placeOfBirth,
        dateOfBirth: new Date(dateOfBirth),
        gender,
        recordStatus: 'active',
        createdBy: userId,
        updatedBy: userId,
      },
    });

    // Update registration to set isLocked to false
    await prisma.registration.update({
      where: { userId },
      data: {
        isLocked: false, // Initially not locked when upgrading
      },
    });

    res.status(200).json({
      message: 'Account upgraded to student successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        recordStatus: updatedUser.recordStatus,
      },
      registration: {
        id: registration.id,
        status: registration.status,
        isLocked: false,
      },
      studentProfile: {
        id: registrationData.id,
        fullName,
        programStudy,
        faculty,
        academicYear,
        semester,
        nationality,
        phoneNumber,
        whatsappNumber,
        address: currentAddress,
        city,
        province,
        birthPlace: placeOfBirth,
        dateOfBirth,
        gender,
      },
    });
  } catch (error) {
    console.error('Upgrade to student error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Export individual functions
export {
  requestVerification,
  verifyCode,
  registerUser,
  loginUser,
  requestStudentVerification,
  verifyStudent,
  upgradeToStudent,
};
