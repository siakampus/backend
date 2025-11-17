import 'dotenv/config';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { PrismaClient } from '../generated/prisma/index.js';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the "uploads" directory
app.use('/uploads', express.static('uploads'));

// CORS middleware for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization'
  );
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Swagger configuration with inline API documentation
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Backend SIA API',
      version: '2.0.0',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token obtained from login endpoint',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['guest', 'student', 'lecturer'] },
            accountType: {
              type: 'string',
              enum: ['guest', 'verified_student', 'full_student'],
            },
            isEmailVerified: { type: 'boolean' },
            isStudentVerified: { type: 'boolean' },
            personalDataCompleted: { type: 'boolean' },
            recordStatus: { type: 'string', enum: ['active', 'inactive'] },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            user: { $ref: '#/components/schemas/User' },
            token: { type: 'string' },
            expiresIn: { type: 'string' },
            nextSteps: { type: 'array', items: { type: 'string' } },
            message: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        RegistrationData: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            userId: { type: 'integer' },
            // Personal Information
            fullName: { type: 'string', nullable: true },
            nik: { type: 'string', nullable: true },
            birthPlace: { type: 'string', nullable: true },
            dateOfBirth: { type: 'string', format: 'date', nullable: true },
            gender: {
              type: 'string',
              enum: ['Male', 'Female'],
              nullable: true,
            },
            motherName: { type: 'string', nullable: true },
            fatherName: { type: 'string', nullable: true },
            guardianName: { type: 'string', nullable: true },
            religion: { type: 'string', nullable: true },
            citizenship: { type: 'string', nullable: true },
            maritalStatus: { type: 'string', nullable: true },
            // Contact Information
            phoneNumber: { type: 'string', nullable: true },
            email: { type: 'string', format: 'email', nullable: true },
            address: { type: 'string', nullable: true },
            city: { type: 'string', nullable: true },
            province: { type: 'string', nullable: true },
            postalCode: { type: 'string', nullable: true },
            country: { type: 'string', nullable: true },
            emergencyContactName: { type: 'string', nullable: true },
            emergencyContactPhone: { type: 'string', nullable: true },
            // Educational Background
            highSchoolName: { type: 'string', nullable: true },
            highSchoolCity: { type: 'string', nullable: true },
            highSchoolProvince: { type: 'string', nullable: true },
            graduationYear: { type: 'integer', nullable: true },
            major: { type: 'string', nullable: true },
            gpa: { type: 'number', format: 'float', nullable: true },
            // University Information
            studentId: { type: 'string', nullable: true },
            faculty: { type: 'string', nullable: true },
            program: { type: 'string', nullable: true },
            semester: { type: 'integer', nullable: true },
            academicYear: { type: 'string', nullable: true },
            // Financial Information
            tuitionFee: { type: 'number', format: 'float', nullable: true },
            scholarshipType: { type: 'string', nullable: true },
            scholarshipAmount: {
              type: 'number',
              format: 'float',
              nullable: true,
            },
            // Documents - MongoDB File IDs
            photoFileId: {
              type: 'string',
              nullable: true,
              description: 'MongoDB ID of photo file',
            },
            ktpFileId: {
              type: 'string',
              nullable: true,
              description: 'MongoDB ID of KTP file',
            },
            diplomaFileId: {
              type: 'string',
              nullable: true,
              description: 'MongoDB ID of diploma file',
            },
            transcriptFileId: {
              type: 'string',
              nullable: true,
              description: 'MongoDB ID of transcript file',
            },
            certificateFileId: {
              type: 'string',
              nullable: true,
              description: 'MongoDB ID of certificate file',
            },
            filesSchemaId: {
              type: 'string',
              nullable: true,
              description: 'JSON array of additional file IDs',
            },
            // System fields
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            createdBy: { type: 'integer', nullable: true },
            updatedBy: { type: 'integer', nullable: true },
            recordStatus: { type: 'string', enum: ['active', 'inactive'] },
          },
        },
      },
    },
    tags: [
      {
        name: 'Authentication',
        description:
          'Login, register, email verification, student verification, refresh token, and user profile',
      },
      {
        name: 'Student – Registration',
        description:
          'Student registration process: section-based data, personal data, file uploads, and PDF generation',
      },
      {
        name: 'Admin – Registration Management',
        description:
          'Admin endpoints for managing student registrations: list, details, validation, feedback, results, and locking',
      },
      {
        name: 'System',
        description: 'System health and monitoring',
      },
    ],
    paths: {
      '/auth/request-verification': {
        post: {
          summary: 'Request email verification OTP',
          description:
            'Send OTP verification code to email using BetterAuth Email OTP system',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email'],
                  properties: {
                    email: {
                      type: 'string',
                      format: 'email',
                      example: 'user@example.com',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'OTP sent successfully via BetterAuth',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      emailSent: { type: 'boolean' },
                      otpCode: {
                        type: 'string',
                        description: 'For testing only',
                      },
                      note: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Bad request',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/verify-code': {
        post: {
          summary: 'Verify email OTP code',
          description: 'Verify the OTP code sent to email using BetterAuth',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'code'],
                  properties: {
                    email: {
                      type: 'string',
                      format: 'email',
                      example: 'user@example.com',
                    },
                    code: {
                      type: 'string',
                      example: '123456',
                      pattern: '^[0-9]{6}$',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'OTP verified successfully via BetterAuth',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      verified: { type: 'boolean' },
                      note: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid verification code',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/register': {
        post: {
          summary: 'Complete user registration',
          description:
            'Complete registration with verified email and user data',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'verificationCode', 'password', 'role'],
                  properties: {
                    email: {
                      type: 'string',
                      format: 'email',
                      example: 'user@example.com',
                    },
                    verificationCode: {
                      type: 'string',
                      pattern: '^[0-9]{6}$',
                      example: '123456',
                    },
                    password: {
                      type: 'string',
                      minLength: 6,
                      example: 'securePassword123',
                    },
                    role: {
                      type: 'string',
                      enum: ['student', 'lecturer', 'guest'],
                      example: 'student',
                    },
                    userData: {
                      type: 'object',
                      properties: {
                        fullName: { type: 'string', example: 'John Doe' },
                        motherName: { type: 'string', example: 'Jane Doe' },
                        nik: { type: 'string', example: '1234567890123456' },
                        phoneNumber: {
                          type: 'string',
                          example: '+628123456789',
                        },
                        gender: {
                          type: 'string',
                          enum: ['male', 'female'],
                          example: 'male',
                        },
                        birthPlace: { type: 'string', example: 'Jakarta' },
                        dateOfBirth: {
                          type: 'string',
                          format: 'date',
                          example: '1990-01-15',
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Registration completed successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Registration failed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/login': {
        post: {
          summary: 'Login user',
          description:
            'Authenticate user and return JWT token with account information',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: {
                      type: 'string',
                      format: 'email',
                      example: 'user@example.com',
                    },
                    password: { type: 'string', example: 'securePassword123' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Login successful',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/LoginResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/request-student-verification': {
        post: {
          summary: 'Request student verification',
          description:
            'Request student status verification with university email (requires guest account)',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['studentId', 'universityEmail'],
                  properties: {
                    studentId: {
                      type: 'string',
                      description: 'University student ID',
                      example: 'STU2024001',
                    },
                    universityEmail: {
                      type: 'string',
                      format: 'email',
                      description: 'University email address',
                      example: 'student@university.edu',
                    },
                    verificationMethod: {
                      type: 'string',
                      enum: ['email', 'manual'],
                      default: 'email',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Student verification request sent',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      requestId: { type: 'integer' },
                      message: { type: 'string' },
                      expiresAt: { type: 'string', format: 'date-time' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Request failed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/verify-student': {
        post: {
          summary: 'Verify student verification code',
          description: 'Verify the code sent to university email',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['verificationCode'],
                  properties: {
                    universityEmail: {
                      type: 'string',
                      format: 'email',
                      description: 'University email address',
                      example: 'student@university.edu',
                    },
                    verificationCode: { type: 'string', example: '654321' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Student verification successful',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      message: { type: 'string' },
                      studentId: { type: 'string' },
                      universityEmail: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Verification failed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/upgrade-to-student': {
        post: {
          summary: 'Upgrade to full student account',
          description:
            'Complete student profile and upgrade verified guest to full student',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: [
                    'fullName',
                    'firstName',
                    'lastName',
                    'gender',
                    'placeOfBirth',
                    'dateOfBirth',
                    'phoneNumber',
                    'programStudy',
                  ],
                  properties: {
                    fullName: { type: 'string', example: 'John Doe' },
                    firstName: { type: 'string', example: 'John' },
                    lastName: { type: 'string', example: 'Doe' },
                    gender: {
                      type: 'string',
                      enum: ['male', 'female'],
                      example: 'male',
                    },
                    placeOfBirth: { type: 'string', example: 'Jakarta' },
                    dateOfBirth: {
                      type: 'string',
                      format: 'date',
                      example: '2000-03-15',
                    },
                    phoneNumber: { type: 'string', example: '+62123456789' },
                    whatsappNumber: { type: 'string', example: '+62123456789' },
                    programStudy: {
                      type: 'string',
                      example: 'Computer Science',
                    },
                    faculty: { type: 'string', example: 'Engineering' },
                    academicYear: { type: 'string', example: '2024' },
                    semester: { type: 'integer', example: 3 },
                    nationality: { type: 'string', example: 'Indonesian' },
                    currentAddress: {
                      type: 'string',
                      example: '123 Main St, Jakarta',
                    },
                    city: { type: 'string', example: 'Jakarta' },
                    province: { type: 'string', example: 'DKI Jakarta' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Account upgraded successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      studentProfile: { type: 'object' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Upgrade failed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/profile': {
        get: {
          summary: 'Get user profile',
          description: 'Get authenticated user profile information',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'User profile retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      user: { $ref: '#/components/schemas/User' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/student-only': {
        get: {
          summary: 'Student-only route',
          description: 'Access restricted to users with student role',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Student access granted',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            403: {
              description: 'Insufficient permissions',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/lecturer-only': {
        get: {
          summary: 'Lecturer-only route',
          description: 'Access restricted to users with lecturer role',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Lecturer access granted',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                    },
                  },
                },
              },
            },
            403: {
              description: 'Insufficient permissions',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/refresh-token': {
        post: {
          summary: 'Refresh JWT token',
          description: 'Generate a new JWT token with extended expiration',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Token refreshed successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      token: { type: 'string' },
                      expiresIn: { type: 'string' },
                      user: { $ref: '#/components/schemas/User' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Invalid token',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/health': {
        get: {
          summary: 'Health check',
          description: 'Check API and database health status',
          tags: ['System'],
          responses: {
            200: {
              description: 'System is healthy',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string' },
                      timestamp: { type: 'string' },
                      database: { type: 'string' },
                    },
                  },
                },
              },
            },
            500: {
              description: 'System error',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string' },
                      timestamp: { type: 'string' },
                      database: { type: 'string' },
                      error: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/auth/student-registration/section/{sectionId}': {
        post: {
          summary: 'Save student registration data by section',
          description:
            'Save or update student registration data for a specific form section',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'sectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration form section',
              schema: { type: 'integer' },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    fields: {
                      type: 'object',
                      description: 'Registration data fields for the section',
                      example: {
                        fullName: 'Rizky Amanda',
                        nik: '3201050705010003',
                        birthPlace: 'Yogyakarta',
                        dateOfBirth: '2001-07-05',
                        gender: 'Female',
                        motherName: 'Siti Aminah',
                      },
                    },
                  },
                  required: ['fields'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Registration data saved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: {
                        type: 'string',
                        example:
                          'Student registration data saved successfully.',
                      },
                      sectionId: { type: 'integer', example: 1 },
                      data: { $ref: '#/components/schemas/RegistrationData' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid request data',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            401: {
              description: 'Unauthorized - Invalid token',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            500: {
              description: 'Server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/student-registration/data': {
        get: {
          summary: 'Get student registration data',
          description:
            'Retrieve all registration data for the authenticated user',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Registration data retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: {
                        type: 'string',
                        example: 'Registration data retrieved successfully',
                      },
                      data: { $ref: '#/components/schemas/RegistrationData' },
                    },
                  },
                },
              },
            },
            404: {
              description: 'No registration data found',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: {
                        type: 'string',
                        example: 'No registration data found for this user',
                      },
                      data: { type: 'null' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized - Invalid token',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            500: {
              description: 'Server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/registration/section/{sectionId}/subsection/{subsectionId}': {
        get: {
          summary: 'Get a specific registration subsection',
          description:
            'Retrieve a specific subsection with its fields and configuration',
          tags: ['Registration - Subsections'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'sectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration section',
              schema: { type: 'integer' },
            },
            {
              name: 'subsectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration subsection',
              schema: { type: 'integer' },
            },
          ],
          responses: {
            200: {
              description: 'Registration subsection retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                      data: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          name: { type: 'string' },
                          sectionId: { type: 'integer' },
                          fields: {
                            type: 'array',
                            items: {
                              type: 'object',
                              properties: {
                                id: { type: 'integer' },
                                fieldName: { type: 'string' },
                                displayLabel: { type: 'string' },
                                isRequired: { type: 'boolean' },
                                isVisible: { type: 'boolean' },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            404: {
              description: 'Subsection not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/auth/registration/section/{sectionId}/subsection/{subsectionId}/save': {
        post: {
          summary: 'Save data for a specific registration subsection',
          description:
            'Save or update registration data for a specific subsection',
          tags: ['Registration - Subsections'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'sectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration section',
              schema: { type: 'integer' },
            },
            {
              name: 'subsectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration subsection',
              schema: { type: 'integer' },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    fields: {
                      type: 'object',
                      description: 'Field data for the subsection',
                      additionalProperties: true,
                    },
                  },
                  required: ['fields'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Subsection data saved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                      sectionId: { type: 'integer' },
                      subsectionId: { type: 'integer' },
                      data: { type: 'object' },
                      validation: { type: 'object' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            403: {
              description: 'Access denied',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/api/files/upload/{documentType}': {
        post: {
          summary: 'Upload document file',
          description:
            'Upload a single document file (photo, KTP, diploma, transcript, certificate)',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'documentType',
              in: 'path',
              required: true,
              description: 'Type of document',
              schema: {
                type: 'string',
                enum: ['photo', 'ktp', 'diploma', 'transcript', 'certificate'],
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    file: { type: 'string', format: 'binary' },
                    description: { type: 'string' },
                  },
                  required: ['file'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'File uploaded successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      file: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          originalName: { type: 'string' },
                          documentType: { type: 'string' },
                          size: { type: 'integer' },
                          uploadedAt: { type: 'string', format: 'date-time' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Upload failed',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/api/files/upload-multiple': {
        post: {
          summary: 'Upload multiple document files',
          description: 'Upload multiple document files',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    files: {
                      type: 'array',
                      items: { type: 'string', format: 'binary' },
                    },
                    description: { type: 'string' },
                  },
                  required: ['files'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Files uploaded successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      files: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            id: { type: 'string' },
                            originalName: { type: 'string' },
                            size: { type: 'integer' },
                            uploadedAt: { type: 'string', format: 'date-time' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/files/{fileId}': {
        get: {
          summary: 'View/download file',
          description: 'Get file content for viewing',
          tags: ['Student – Registration'],
          parameters: [
            {
              name: 'fileId',
              in: 'path',
              required: true,
              description: 'MongoDB file ID',
              schema: { type: 'string' },
            },
          ],
          responses: {
            200: {
              description: 'File content',
              content: {
                'application/octet-stream': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
            404: {
              description: 'File not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
        delete: {
          summary: 'Delete file',
          description: 'Delete uploaded file',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'fileId',
              in: 'path',
              required: true,
              description: 'MongoDB file ID',
              schema: { type: 'string' },
            },
          ],
          responses: {
            200: {
              description: 'File deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/personaldata/{type}': {
        get: {
          summary: 'Fetch personal data by type',
          description:
            'Get personal data for the authenticated user by type (1=personal, 2=contact, 3=documents)',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'type',
              in: 'path',
              required: true,
              description:
                'Type of data to fetch (1 for personal, 2 for contact, 3 for documents)',
              schema: {
                type: 'integer',
                enum: [1, 2, 3],
              },
            },
          ],
          responses: {
            200: {
              description: 'Personal data fetched successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      type: {
                        type: 'integer',
                        example: 1,
                      },
                      data: {
                        type: 'object',
                        description: 'Personal data object',
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid type parameter',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'Data not found',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
        put: {
          summary: 'Update personal data by type',
          description:
            'Update personal data for the authenticated user by type (1=personal, 2=contact, 3=documents)',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'type',
              in: 'path',
              required: true,
              description:
                'Type of data to update (1 for personal, 2 for contact, 3 for documents)',
              schema: {
                type: 'integer',
                enum: [1, 2, 3],
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {
                    kk_file: {
                      type: 'string',
                      format: 'binary',
                      description:
                        'Kartu Keluarga file (PDF, JPG, PNG) - for type 3',
                    },
                    ktp_file: {
                      type: 'string',
                      format: 'binary',
                      description: 'KTP file (PDF, JPG, PNG) - for type 3',
                    },
                    fullName: {
                      type: 'string',
                      description: 'Full name - for type 1',
                    },
                    nik: {
                      type: 'string',
                      description: 'National ID number - for type 1',
                    },
                    birthPlace: {
                      type: 'string',
                      description: 'Birth place - for type 1',
                    },
                    dateOfBirth: {
                      type: 'string',
                      format: 'date',
                      description: 'Date of birth - for type 1',
                    },
                    gender: {
                      type: 'string',
                      enum: ['Male', 'Female'],
                      description: 'Gender - for type 1',
                    },
                    phoneNumber: {
                      type: 'string',
                      description: 'Phone number - for type 2',
                    },
                    email: {
                      type: 'string',
                      format: 'email',
                      description: 'Email address - for type 2',
                    },
                    address: {
                      type: 'string',
                      description: 'Address - for type 2',
                    },
                    city: {
                      type: 'string',
                      description: 'City - for type 2',
                    },
                  },
                },
              },
              'application/json': {
                schema: {
                  type: 'object',
                  description: 'Data to update for type 1 and 2',
                  example: {
                    fullName: 'John Doe',
                    nik: '1234567890123456',
                    birthPlace: 'Jakarta',
                    dateOfBirth: '1990-01-15',
                    gender: 'Male',
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Data updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      type: { type: 'integer' },
                      data: { type: 'object' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid request',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'Data not found',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/personaldata/lock': {
        put: {
          summary: 'Lock personal data',
          description: 'Lock personal data to prevent further modifications',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Personal data locked successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'Registration not found',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/personaldata/generate-pdf': {
        post: {
          summary: 'Generate PDF proof of registration',
          description:
            'Generate a PDF document containing the user registration data',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'PDF generated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: {
                        type: 'string',
                        example: 'PDF generated successfully',
                      },
                      downloadUrl: {
                        type: 'string',
                        example:
                          'http://localhost:3000/uploads/pdfs/registration_123.pdf',
                      },
                      path: {
                        type: 'string',
                        example: 'uploads/pdfs/registration_123.pdf',
                      },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'Registration not found',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                    },
                  },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: { type: 'string' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/personaldata/locked': {
        get: {
          summary: 'Get personal data lock status',
          description:
            'Retrieve the lock status of personal data for the authenticated user',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Personal data lock status retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      isPersonalDataLocked: {
                        type: 'boolean',
                        description:
                          'True if personal data is locked, false otherwise',
                        example: false,
                      },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Unauthorized - JWT token required',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'Registration not found for this user',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: {
                        type: 'string',
                        example: 'Registration not found for this user',
                      },
                    },
                  },
                },
              },
            },
            500: {
              description: 'Internal server error',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      error: {
                        type: 'string',
                        example: 'Internal server error',
                      },
                      message: {
                        type: 'string',
                        example: 'Database connection failed',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// Create complete swagger specification by merging inline definitions with JSDoc annotations
const swaggerSpec = swaggerJsdoc({
  ...swaggerOptions,
  apis: ['./src/controller/**/*.js', './src/index.js'],
});

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      database: 'Connected',
    });
  } catch (error) {
    res.status(500).json({
      status: 'Error',
      timestamp: new Date().toISOString(),
      database: 'Disconnected',
      error: error.message,
    });
  }
});

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'Backend SIA API',
    version: '1.0.0',
    documentation: `/api-docs`,
    health: '/health',
  });
});

// Import and use separated auth controllers
import loginRegisterController from './controller/loginregistercontrollers.js';
import authController from './controller/authcontrollers.js';

if (loginRegisterController) {
  app.use('/auth', loginRegisterController);
}

if (authController) {
  app.use('/auth', authController);
}

// BetterAuth integration - handled within the auth system
// The auth handlers are integrated into the existing auth controller

// Import and use file controllers
import fileController from './controller/fileController.js';
if (fileController) {
  app.use('/api/files', fileController);
}

import personalDataController from './controller/personalDataController.js';
import { authenticateJWT } from './middleware/auth.js';
app.use('/personaldata', authenticateJWT, personalDataController);

import registrationController from './controller/registrationController.js';
app.use('/auth/registration', registrationController);

// Import subsection controller functions
import {
  getRegistrationSubsection,
  saveRegistrationSubsection,
} from './controller/registrationSubsectionController.js';

// Add subsection routes
app.get(
  '/auth/registration/section/:sectionId/subsection/:subsectionId',
  authenticateJWT,
  getRegistrationSubsection
);
app.post(
  '/auth/registration/section/:sectionId/subsection/:subsectionId/save',
  authenticateJWT,
  saveRegistrationSubsection
);

import adminController from './controller/AdminController.js';
app.use('/admin', adminController);

import { errorHandler } from './middleware/errorHandler.js';

// Error handling middleware
app.use(errorHandler);

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`Health Check: http://localhost:${PORT}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
