import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '../../generated/prisma/index.js';
import { isUniversityEmail } from '../../config.js';
import {
  login,
  authenticateJWT,
  register,
  requestEmailVerification,
  verifyEmailCode,
} from '../middleware/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

/**
 * @swagger
 * /auth/request-verification:
 *   post:
 *     summary: Request email verification code
 *     tags: [Authentication]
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

/**
 * @swagger
 * /auth/verify-code:
 *   post:
 *     summary: Verify email verification code
 *     tags: [Authentication]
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

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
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
 *     tags: [Authentication]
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
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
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

/**
 * @swagger
 * /auth/verify-student:
 *   post:
 *     summary: Verify student status with OTP from university email
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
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

/**
 * @swagger
 * /auth/student-registration/data:
 *   get:
 *     summary: Get student registration data
 *     description: Retrieve all registration data for the authenticated user
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Registration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *       404:
 *         description: Registration data not found
 *       500:
 *         description: Internal server error
 */
async function getStudentRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    // Query registration data using raw SQL to avoid schema issues
    const registrationData = await prisma.$queryRaw`
      SELECT * FROM registration_data 
      WHERE user_id = ${userId} 
      ORDER BY created_at DESC 
      LIMIT 1
    `;

    if (!registrationData || registrationData.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No registration data found for this user',
      });
    }

    const data = registrationData[0];

    // Format the response to match expected structure
    const formattedData = {
      personalInfo: {
        fullName: data.full_name,
        nik: data.nik,
        birthPlace: data.birth_place,
        dateOfBirth: data.date_of_birth,
        gender: data.gender,
        motherName: data.mother_name,
        fatherName: data.father_name,
        guardianName: data.guardian_name,
        religion: data.religion,
        citizenship: data.citizenship,
        maritalStatus: data.marital_status,
      },
      contactInfo: {
        phoneNumber: data.phone_number,
        email: data.email || req.user.email,
        address: data.address,
        city: data.city,
        province: data.province,
        postalCode: data.postal_code,
        country: data.country,
        emergencyContactName: data.emergency_contact_name,
        emergencyContactPhone: data.emergency_contact_phone,
      },
      educationInfo: {
        highSchoolName: data.high_school_name,
        highSchoolCity: data.high_school_city,
        highSchoolProvince: data.high_school_province,
        graduationYear: data.graduation_year,
        major: data.major,
        gpa: data.gpa,
        studentId: data.student_id,
        faculty: data.faculty,
        program: data.program,
        semester: data.semester,
        academicYear: data.academic_year,
      },
      financialInfo: {
        tuitionFee: data.tuition_fee,
        scholarshipType: data.scholarship_type,
        scholarshipAmount: data.scholarship_amount,
      },
      documents: {
        photoFileId: data.photo_file_id,
        ktpFileId: data.ktp_file_id,
        diplomaFileId: data.diploma_file_id,
        transcriptFileId: data.transcript_file_id,
        certificateFileId: data.certificate_file_id,
        filesSchemaId: data.files_schema_id,
      },
      metadata: {
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        recordStatus: data.record_status,
      },
    };

    res.status(200).json({
      success: true,
      message: 'Registration data retrieved successfully',
      data: formattedData,
    });
  } catch (error) {
    console.error('Get student registration data error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}

/**
 * Upgrade guest user to student
 */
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

    // Create student profile (if your schema has it)
    // Note: Based on your schema, you might want to create a Registration record instead

    // Create registration record for the student
    const registration = await prisma.registration.upsert({
      where: { userId },
      update: {
        status: 'active',
      },
      create: {
        userId,
        status: 'active',
        registrationSettingsId: 'default',
      },
    });

    // Create or update registration data with the provided information
    const registrationData = await prisma.registrationData.upsert({
      where: { userId },
      update: {
        fullName,
        phoneNumber,
        faculty,
        program: programStudy,
        academicYear,
        semester,
        updatedAt: new Date(),
        updatedBy: userId,
      },
      create: {
        userId,
        fullName,
        phoneNumber,
        faculty,
        program: programStudy,
        academicYear,
        semester,
        recordStatus: 'active',
        createdBy: userId,
        updatedBy: userId,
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
      studentProfile: {
        fullName,
        programStudy,
        faculty,
        academicYear,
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

/**
 * Save student registration data by section
 */
async function saveRegistrationSection(req, res) {
  try {
    const userId = req.user.id;
    const sectionId = parseInt(req.params.sectionId);
    const { fields } = req.body;

    // Validate input
    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== 'student') {
      return res.status(403).json({
        error: 'Access denied. Student role required.',
      });
    }

    // Import the service dynamically to avoid circular dependency
    const { default: registrationService } = await import(
      '../services/registrationSectionService.js'
    );

    // Use the service to save data
    const result = await registrationService.saveRegistrationData(
      userId,
      sectionId,
      fields
    );

    res.status(200).json({
      message: 'Student registration data saved successfully.',
      sectionId,
      data: result.data,
      validation: result.validation,
    });
  } catch (error) {
    console.error('Save registration section error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * Get all registration sections structure
 */
async function getRegistrationSections(req, res) {
  try {
    const { default: registrationService } = await import(
      '../services/registrationSectionService.js'
    );
    const sections = await registrationService.getAllSections();

    res.status(200).json({
      success: true,
      message: 'Registration sections retrieved successfully',
      data: sections,
    });
  } catch (error) {
    console.error('Get registration sections error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * Get specific registration section by ID
 */
async function getRegistrationSectionById(req, res) {
  try {
    const sectionId = parseInt(req.params.sectionId);

    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    const { default: registrationService } = await import(
      '../services/registrationSectionService.js'
    );
    const section = await registrationService.getSectionById(sectionId);

    res.status(200).json({
      success: true,
      message: 'Registration section retrieved successfully',
      data: section,
    });
  } catch (error) {
    console.error('Get registration section error:', error);
    if (error.message.includes('not found')) {
      res.status(404).json({
        error: error.message,
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        message: error.message,
      });
    }
  }
}

/**
 * Get formatted registration data by categories
 */
async function getFormattedRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    const { default: registrationService } = await import(
      '../services/registrationSectionService.js'
    );
    const formattedData =
      await registrationService.getFormattedRegistrationData(userId);

    if (!formattedData) {
      return res.status(404).json({
        success: false,
        message: 'No registration data found for this user',
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Registration data retrieved successfully',
      data: formattedData,
    });
  } catch (error) {
    console.error('Get formatted registration data error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Route definitions
router.post('/request-verification', requestVerification);
router.post('/verify-code', verifyCode);
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post(
  '/request-student-verification',
  authenticateJWT,
  requestStudentVerification
);
router.post('/verify-student', authenticateJWT, verifyStudent);
router.post('/upgrade-to-student', authenticateJWT, upgradeToStudent);
router.post(
  '/student-registration/section/:sectionId',
  authenticateJWT,
  saveRegistrationSection
);
router.get(
  '/student-registration/data',
  authenticateJWT,
  getStudentRegistrationData
);

export default router;
