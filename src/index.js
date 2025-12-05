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
        name: 'Admin – Payment Management',
        description:
          'Admin endpoints for managing user payments: list, details, confirmation, and proof file downloads',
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
      '/user/profile': {
        get: {
          summary: 'Get user profile',
          description:
            'Retrieve current user profile information including phone number and profile picture',
          tags: ['User Profile'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Profile retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      user: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          email: { type: 'string', format: 'email' },
                          role: { type: 'string' },
                          phoneNumber: { type: 'string', nullable: true },
                          fullName: { type: 'string', nullable: true },
                          profilePicture: {
                            type: 'object',
                            nullable: true,
                            properties: {
                              id: { type: 'integer' },
                              filename: { type: 'string' },
                              originalName: { type: 'string' },
                              path: { type: 'string' },
                              uploadedAt: {
                                type: 'string',
                                format: 'date-time',
                              },
                            },
                          },
                          createdAt: { type: 'string', format: 'date-time' },
                          updatedAt: { type: 'string', format: 'date-time' },
                        },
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
              description: 'User not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/user/phone': {
        put: {
          summary: 'Update phone number',
          description: 'Update user phone number',
          tags: ['User Profile'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['phoneNumber'],
                  properties: {
                    phoneNumber: {
                      type: 'string',
                      example: '+628123456789',
                      description:
                        'Phone number (10-15 digits, can include +, spaces, hyphens, parentheses)',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Phone number updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      phoneNumber: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid phone number format',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            403: {
              description: 'Data locked - cannot modify',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
            404: {
              description: 'User data not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/user/profile-picture': {
        post: {
          summary: 'Upload profile picture',
          description:
            'Upload or update user profile picture (JPEG, JPG, PNG only, max 5MB)',
          tags: ['User Profile'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['profilePicture'],
                  properties: {
                    profilePicture: {
                      type: 'string',
                      format: 'binary',
                      description:
                        'Profile picture file (JPEG, JPG, PNG only, max 5MB)',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Profile picture uploaded successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      profilePicture: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          filename: { type: 'string' },
                          originalName: { type: 'string' },
                          path: { type: 'string' },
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
              description: 'Invalid file or no file uploaded',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
        get: {
          summary: 'Get profile picture',
          description: 'Retrieve user profile picture file',
          tags: ['User Profile'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Profile picture file',
              content: {
                'image/jpeg': {
                  schema: {
                    type: 'string',
                    format: 'binary',
                  },
                },
                'image/png': {
                  schema: {
                    type: 'string',
                    format: 'binary',
                  },
                },
              },
            },
            404: {
              description: 'Profile picture not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
                },
              },
            },
          },
        },
        delete: {
          summary: 'Delete profile picture',
          description: 'Remove user profile picture',
          tags: ['User Profile'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Profile picture deleted successfully',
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
            404: {
              description: 'Profile picture not found',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorResponse' },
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

      '/auth/student-registration/result': {
        get: {
          summary: 'Get student registration result',
          description:
            'Retrieve the registration result for the authenticated student',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Registration result retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: {
                        type: 'object',
                        properties: {
                          result: {
                            type: 'string',
                            enum: ['passed', 'failed', 'pending'],
                            description: 'Registration result status',
                          },
                          feedback: {
                            type: 'string',
                            nullable: true,
                            description:
                              'Feedback provided if result is failed',
                          },
                          feedbackBy: {
                            type: 'string',
                            nullable: true,
                            description: 'Email of admin who provided feedback',
                          },
                          status: {
                            type: 'string',
                            description: 'Raw database status',
                          },
                          isLocked: { type: 'boolean' },
                          isPersonalDataLocked: { type: 'boolean' },
                        },
                      },
                    },
                  },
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
                      success: { type: 'boolean' },
                      message: { type: 'string' },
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
      '/admissiondata/{type}': {
        get: {
          summary: 'Fetch admission data by type',
          description:
            'Get admission data for the authenticated user by type (1=personal, 2=contact, 3=documents)',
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
              description: 'Admission data fetched successfully',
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
                        description: 'Admission data object',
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
          summary: 'Update admission data by type',
          description:
            'Update admission data for the authenticated user by type (1=personal, 2=contact, 3=documents)',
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
      '/admissiondata/lock': {
        put: {
          summary: 'Lock admission data',
          description: 'Lock admission data to prevent further modifications',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Admission data locked successfully',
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
      '/admissiondata/generate-pdf': {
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
      '/admissiondata/locked': {
        get: {
          summary: 'Get admission data lock status',
          description:
            'Retrieve the lock status of admission data for the authenticated user',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Admission data lock status retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      isPersonalDataLocked: {
                        type: 'boolean',
                        description:
                          'True if admission data is locked, false otherwise',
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
      '/auth/verify-code': {
        post: {
          summary: 'Verify email verification code',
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
                    },
                    code: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Email verified successfully',
            },
            400: {
              description: 'Bad request',
            },
          },
        },
      },
      '/auth/register': {
        post: {
          summary: 'Register a new user',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: [
                    'email',
                    'token',
                    'password',
                    'confirmPassword',
                    'fullName',
                  ],
                  properties: {
                    email: {
                      type: 'string',
                      format: 'email',
                      description:
                        "User's email address (must match PendingRegistration)",
                    },
                    token: {
                      type: 'string',
                      description:
                        'Verification code from PendingRegistration.verificationCode',
                    },
                    password: {
                      type: 'string',
                      minLength: 8,
                    },
                    confirmPassword: {
                      type: 'string',
                    },
                    nationality: {
                      type: 'string',
                    },
                    nik: {
                      type: 'string',
                    },
                    fullName: {
                      type: 'string',
                    },
                    academicTitle: {
                      type: 'string',
                    },
                    lastDiplomaName: {
                      type: 'string',
                    },
                    placeOfBirth: {
                      type: 'string',
                    },
                    dateOfBirth: {
                      type: 'string',
                      format: 'date',
                    },
                    gender: {
                      type: 'string',
                    },
                    motherName: {
                      type: 'string',
                    },
                    phoneNumber: {
                      type: 'string',
                    },
                    whatsappNumber: {
                      type: 'string',
                    },
                    telegramNumber: {
                      type: 'string',
                    },
                    telegramUsername: {
                      type: 'string',
                    },
                    lineNumber: {
                      type: 'string',
                    },
                    lineId: {
                      type: 'string',
                    },
                    checkDisclaimer: {
                      type: 'boolean',
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'User registered successfully',
            },
            400: {
              description: 'Validation error',
            },
            401: {
              description:
                'Invalid email, token, or verification expired/not verified',
            },
            409: {
              description: 'Email already registered',
            },
            500: {
              description: 'Internal server error',
            },
          },
        },
      },
      '/auth/login': {
        post: {
          summary: 'Login a user',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password', 'captchaToken'],
                  properties: {
                    email: {
                      type: 'string',
                    },
                    password: {
                      type: 'string',
                    },
                    captchaToken: {
                      type: 'string',
                      description: 'Cloudflare Turnstile CAPTCHA token',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Login successful',
            },
            400: {
              description: 'Bad request (e.g., CAPTCHA verification failed)',
            },
            401: {
              description: 'Unauthorized',
            },
            500: {
              description: 'Internal server error',
            },
          },
        },
      },
      '/auth/profile': {
        get: {
          summary: 'Get user profile',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'User profile retrieved successfully',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/User' },
                },
              },
            },
            401: {
              description: 'Unauthorized',
            },
          },
        },
      },
      '/auth/refresh-token': {
        post: {
          summary: 'Refresh JWT token',
          tags: ['Authentication'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Token refreshed successfully',
            },
            401: {
              description: 'Invalid token',
            },
          },
        },
      },
      '/auth/registration/sections': {
        get: {
          summary: 'Get all registration sections structure',
          description:
            'Retrieve all registration sections with their fields and subsections',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Registration sections retrieved successfully',
            },
            500: {
              description: 'Internal server error',
            },
          },
        },
      },
      '/auth/registration/section/{sectionId}': {
        get: {
          summary: 'Get specific registration section by ID',
          description:
            'Retrieve a specific registration section with its fields and subsections',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'sectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration section',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Registration section retrieved successfully',
            },
            404: {
              description: 'Section not found',
            },
            500: {
              description: 'Internal server error',
            },
          },
        },
      },
      '/auth/registration/section/{sectionId}': {
        post: {
          summary: 'Save student registration data by section',
          description: 'Save registration data for a specific section',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'sectionId',
              in: 'path',
              required: true,
              description: 'ID of the registration section',
              schema: {
                type: 'integer',
              },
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
                        fullName: 'John Doe',
                        nik: '3201234567890123',
                        birthPlace: 'Jakarta',
                        dateOfBirth: '1995-05-15',
                        gender: 'Laki-laki',
                        address: 'Jl. Kebon Jeruk No. 123',
                        province: 'DKI Jakarta',
                        postalCode: '11530',
                        phoneNumber: '08123456789',
                        fatherName: 'Ahmad Sutrisno',
                        motherName: 'Siti Nurhaliza',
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
              description: 'Registration section data saved successfully',
            },
            400: {
              description: 'Invalid request data',
            },
            401: {
              description: 'Unauthorized - Invalid token',
            },
            500: {
              description: 'Server error',
            },
          },
        },
      },
      '/admin/registrations': {
        get: {
          summary: 'Get all student registrations',
          description:
            'Retrieve paginated list of all student registrations with filtering options',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'page',
              in: 'query',
              description: 'Page number (default: 1)',
              schema: {
                type: 'integer',
                minimum: 1,
                default: 1,
              },
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Number of items per page (default: 10)',
              schema: {
                type: 'integer',
                minimum: 1,
                maximum: 100,
                default: 10,
              },
            },
            {
              name: 'search',
              in: 'query',
              description: 'Search by name, email, or NIK',
              schema: {
                type: 'string',
              },
            },
            {
              name: 'status',
              in: 'query',
              description: 'Filter by validation status',
              schema: {
                type: 'string',
                enum: ['pending', 'validated', 'rejected'],
              },
            },
          ],
          responses: {
            200: {
              description: 'List of student registrations',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            id: { type: 'integer' },
                            fullName: { type: 'string' },
                            email: { type: 'string' },
                            nik: { type: 'string' },
                            phoneNumber: { type: 'string' },
                            validationStatus: { type: 'string' },
                            createdAt: { type: 'string', format: 'date-time' },
                          },
                        },
                      },
                      pagination: {
                        type: 'object',
                        properties: {
                          page: { type: 'integer' },
                          limit: { type: 'integer' },
                          total: { type: 'integer' },
                          totalPages: { type: 'integer' },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/registrations/{id}': {
        get: {
          summary: 'Get student registration by ID',
          description:
            'Retrieve detailed information for a specific student registration',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Registration ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Student registration details',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          fullName: { type: 'string' },
                          email: { type: 'string' },
                          nik: { type: 'string' },
                          birthPlace: { type: 'string' },
                          dateOfBirth: { type: 'string', format: 'date' },
                          gender: { type: 'string' },
                          address: { type: 'string' },
                          phoneNumber: { type: 'string' },
                          validationStatus: { type: 'string' },
                          feedback: { type: 'string' },
                          createdAt: { type: 'string', format: 'date-time' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid registration ID' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Registration not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/registrations/validate': {
        post: {
          summary: 'Validate student registrations',
          description: 'Batch validate multiple student registrations',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    registrationIds: {
                      type: 'array',
                      items: { type: 'integer' },
                      description: 'Array of registration IDs to validate',
                    },
                    action: {
                      type: 'string',
                      enum: ['approve', 'reject'],
                      description: 'Validation action to perform',
                    },
                  },
                  required: ['registrationIds', 'action'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Registrations validated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                      validated: { type: 'integer' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid request data' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/admissiondata/{id}': {
        get: {
          summary: 'Get admission data by ID',
          description: 'Retrieve admission data details for a student',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Admission data ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Admission data details',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      data: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          fullName: { type: 'string' },
                          nik: { type: 'string' },
                          birthPlace: { type: 'string' },
                          dateOfBirth: { type: 'string', format: 'date' },
                          address: { type: 'string' },
                          phoneNumber: { type: 'string' },
                          email: { type: 'string' },
                          createdAt: { type: 'string', format: 'date-time' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid admission data ID' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Admission data not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/registration/{id}/feedback': {
        patch: {
          summary: 'Provide feedback for registration',
          description: 'Add feedback comment to a student registration',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Registration ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    feedback: {
                      type: 'string',
                      description: 'Feedback comment for the registration',
                      example: 'Please upload a clearer photo of your ID card',
                    },
                  },
                  required: ['feedback'],
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Feedback provided successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                      feedback: { type: 'string' },
                      feedbackBy: { type: 'string' },
                      updatedAt: { type: 'string', format: 'date-time' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid request data' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Registration not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admissiondata/lock': {
        put: {
          summary: 'Lock student registration data',
          description:
            'Lock the student registration data to prevent further modifications',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Registration data locked successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean' },
                      message: { type: 'string' },
                      isLocked: { type: 'boolean' },
                    },
                  },
                },
              },
            },
            400: { description: 'Data already locked' },
            401: { description: 'Unauthorized' },
            404: { description: 'Registration data not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admissiondata/generate-pdf': {
        post: {
          summary: 'Generate proof of registration PDF',
          description:
            'Generate a PDF document as proof of student registration',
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
                      message: { type: 'string' },
                      downloadUrl: {
                        type: 'string',
                        description: 'Direct download URL for the PDF',
                        example:
                          'http://localhost:8000/uploads/pdfs/bukti-peserta-3-1732180123456.pdf',
                      },
                      path: {
                        type: 'string',
                        description: 'Relative path to the PDF file',
                        example:
                          'uploads/pdfs/bukti-peserta-3-1732180123456.pdf',
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            404: { description: 'Registration not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/api/payment-registration/upload': {
        post: {
          summary: 'Upload registration payment proof',
          description:
            'Guest user uploads payment proof file for registration bill',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    file: {
                      type: 'string',
                      format: 'binary',
                      description: 'Payment proof file (PDF, JPG, PNG)',
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Payment proof uploaded successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      paymentId: { type: 'integer' },
                      fileUrl: { type: 'string' },
                      status: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: { description: 'Bad request or bill already verified' },
            401: { description: 'Unauthorized' },
            403: { description: 'Forbidden - guest role required' },
            404: { description: 'Bill not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/api/payment-registration/status': {
        get: {
          summary: 'Get payment status by admission path',
          description:
            'Get payment status for registration bill based on the admission path selected by student',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'admissionPathId',
              in: 'query',
              required: true,
              description: 'ID of the admission path selected by student',
              schema: { type: 'integer' },
            },
          ],
          responses: {
            200: {
              description: 'Payment status retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      billName: { type: 'string' },
                      status: {
                        type: 'string',
                        enum: ['UNPAID', 'PENDING_VERIFICATION', 'VERIFIED'],
                      },
                      payment: {
                        type: 'object',
                        nullable: true,
                        properties: {
                          id: { type: 'integer' },
                          paymentDate: { type: 'string', format: 'date-time' },
                          fileUrl: { type: 'string', nullable: true },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Missing or invalid admissionPathId parameter',
            },
            401: { description: 'Unauthorized' },
            403: {
              description:
                'Admission path does not belong to user or forbidden',
            },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/payments': {
        get: {
          summary: 'List all payments',
          description:
            'Retrieve all payments with bill info, user info, status, and proof file download URL',
          tags: ['Admin – Payment Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'billName',
              in: 'query',
              description: 'Filter by bill name',
              required: false,
              schema: {
                type: 'string',
              },
            },
            {
              name: 'status',
              in: 'query',
              description: 'Filter by payment status',
              required: false,
              schema: {
                type: 'string',
                enum: ['UNPAID', 'PENDING_VERIFICATION', 'VERIFIED'],
              },
            },
          ],
          responses: {
            200: {
              description: 'List of payments retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer' },
                        billId: { type: 'integer' },
                        billName: { type: 'string' },
                        billStatus: { type: 'string' },
                        userId: { type: 'integer' },
                        userEmail: { type: 'string', format: 'email' },
                        proofFileDownloadUrl: {
                          type: 'string',
                          nullable: true,
                        },
                        paymentDate: { type: 'string', format: 'date-time' },
                        createdAt: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/payments/{paymentId}': {
        get: {
          summary: 'Get payment details',
          description:
            'Return full payment details including user, bill, status, payment date, and proof file download URL',
          tags: ['Admin – Payment Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'paymentId',
              in: 'path',
              required: true,
              description: 'Payment ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Payment details retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'integer' },
                      billId: { type: 'integer' },
                      billName: { type: 'string' },
                      billStatus: { type: 'string' },
                      userId: { type: 'integer' },
                      userEmail: { type: 'string', format: 'email' },
                      proofFileDownloadUrl: {
                        type: 'string',
                        nullable: true,
                      },
                      paymentDate: { type: 'string', format: 'date-time' },
                      createdAt: { type: 'string', format: 'date-time' },
                      updatedAt: { type: 'string', format: 'date-time' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid payment ID' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Payment not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/payments/{paymentId}/confirm': {
        patch: {
          summary: 'Confirm a payment',
          description:
            'Admin can confirm a payment, updating payment and bill status. Only payments with status PENDING_VERIFICATION can be confirmed',
          tags: ['Admin – Payment Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'paymentId',
              in: 'path',
              required: true,
              description: 'Payment ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Payment confirmed successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'integer' },
                      billId: { type: 'integer' },
                      billName: { type: 'string' },
                      billStatus: { type: 'string' },
                      userId: { type: 'integer' },
                      userEmail: { type: 'string', format: 'email' },
                      proofFileDownloadUrl: {
                        type: 'string',
                        nullable: true,
                      },
                      paymentDate: { type: 'string', format: 'date-time' },
                      message: { type: 'string' },
                    },
                  },
                },
              },
            },
            400: {
              description:
                'Invalid payment ID or only pending payments can be confirmed',
            },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Payment not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/registrations/{userId}/unlock-registration': {
        put: {
          summary: 'Unlock registration lock',
          description:
            'Unlock the registration lock for a user. Only unlocks isLocked field.',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'userId',
              in: 'path',
              required: true,
              description: 'User ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Registration unlock successful',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      isLocked: { type: 'boolean' },
                      isPersonalDataLocked: { type: 'boolean' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid user ID' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Registration not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/registrations/{userId}/unlock-personal-data': {
        put: {
          summary: 'Unlock personal data lock',
          description:
            'Unlock the personal data lock for a user. Only unlocks isPersonalDataLocked field.',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'userId',
              in: 'path',
              required: true,
              description: 'User ID',
              schema: {
                type: 'integer',
              },
            },
          ],
          responses: {
            200: {
              description: 'Personal data unlock successful',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      isLocked: { type: 'boolean' },
                      isPersonalDataLocked: { type: 'boolean' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid user ID' },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            404: { description: 'Registration not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admission-paths/active': {
        get: {
          summary: 'Get active admission paths',
          description:
            'Retrieve list of all active admission paths within valid date range',
          tags: ['Student – Registration'],
          responses: {
            200: {
              description: 'Active admission paths retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer' },
                        name: { type: 'string' },
                        description: { type: 'string', nullable: true },
                        startDate: { type: 'string', format: 'date-time' },
                        endDate: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
                },
              },
            },
            500: { description: 'Server error' },
          },
        },
      },
      '/admission-paths/select': {
        post: {
          summary: 'Select admission path',
          description:
            'Student selects an admission path. Only one path per student allowed.',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['admissionPathId'],
                  properties: {
                    admissionPathId: {
                      type: 'integer',
                      example: 1,
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Admission path selected successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      admissionPathId: { type: 'integer' },
                      name: { type: 'string' },
                      registrationId: { type: 'integer' },
                    },
                  },
                },
              },
            },
            400: {
              description:
                'Bad request - path not active, already selected, or invalid date range',
            },
            401: { description: 'Unauthorized' },
            404: { description: 'Admission path not found' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admission-paths/selected': {
        get: {
          summary: 'Get selected admission path',
          description:
            'Retrieve the admission path selected by the authenticated student',
          tags: ['Student – Registration'],
          security: [{ BearerAuth: [] }],
          responses: {
            200: {
              description: 'Selected admission path retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      admissionPathId: { type: 'integer' },
                      name: { type: 'string' },
                      description: { type: 'string', nullable: true },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            404: { description: 'No admission path selected' },
            500: { description: 'Server error' },
          },
        },
      },
      '/admin/admission-paths': {
        get: {
          summary: 'List all admission paths',
          description: 'Retrieve all admission paths with pagination',
          tags: ['Admin – Registration Management'],
          security: [{ BearerAuth: [] }],
          parameters: [
            {
              name: 'skip',
              in: 'query',
              description: 'Number of records to skip',
              required: false,
              schema: { type: 'integer', default: 0 },
            },
            {
              name: 'take',
              in: 'query',
              description: 'Number of records to take',
              required: false,
              schema: { type: 'integer', default: 10 },
            },
          ],
          responses: {
            200: {
              description: 'Admission paths retrieved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            id: { type: 'integer' },
                            name: { type: 'string' },
                            description: { type: 'string', nullable: true },
                            status: { type: 'string' },
                            startDate: { type: 'string', format: 'date-time' },
                            endDate: { type: 'string', format: 'date-time' },
                          },
                        },
                      },
                      pagination: {
                        type: 'object',
                        properties: {
                          skip: { type: 'integer' },
                          take: { type: 'integer' },
                          total: { type: 'integer' },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: { description: 'Unauthorized' },
            403: { description: 'Admin access required' },
            500: { description: 'Server error' },
          },
        },
      },
    },
  },
};

// Create complete swagger specification with inline definitions only
const swaggerSpec = swaggerOptions.definition;

// Swagger UI and OpenAPI JSON endpoint
app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Database connection check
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
// Import all routes
import routes from './routes.js';
app.use('/', routes);

import paymentController from './controller/paymentController.js';
app.use('/api/payment-registration', paymentController);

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
  const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;

  console.log('Server Started Successfully!');
  console.log(`Server running on: ${baseUrl}`);
  console.log(`API Documentation: ${baseUrl}/api-docs`);
  console.log(`Health Check: ${baseUrl}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
