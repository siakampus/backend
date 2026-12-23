/**
 * OpenAPI 3.0 specification for the SIA Kampus backend.
 *
 * This object is consumed by swagger-jsdoc and mounted via swagger-ui-express
 * in src/index.js. Keep route documentation here rather than as inline JSDoc
 * in controller files so the spec stays centrally visible.
 */
export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Backend SIA API',
    version: '2.0.0',
    description:
      'Student Information System API for registration, authentication, and payment management',
  },
  servers: [
    {
      url: '/',
      description: 'Current server',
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
      name: 'Admin – Lecture Management',
      description:
        'Admin endpoints for managing lectures/classes: create, list, update, delete, assign lecturers, enroll students, and view attendance',
    },
    {
      name: 'Admin – User Management',
      description:
        'Admin endpoints for managing users: list, view details, change roles, activate/deactivate, and reset passwords',
    },
    {
      name: 'Admin – Lecturer Management',
      description:
        'Admin endpoints for managing lecturer accounts: create, list, update, and deactivate/reactivate',
    },
    {
      name: 'Lecturer – Assistant Lecturer Assignment',
      description:
        'Lecturer endpoints for assigning students as assistant lecturers and managing their roles',
    },
    {
      name: 'Course Management',
      description:
        'Course CRUD for admin/lecturer and course viewing for students',
    },
    {
      name: 'Assignment Management',
      description:
        'Assignment CRUD for admin/lecturer, student submission, and grading',
    },
    {
      name: 'Course Materials',
      description:
        'Course material CRUD for admin/lecturer (with file upload) and material viewing for students',
    },
    {
      name: 'System',
      description: 'System health and monitoring',
    },
    {
      name: 'Admission Paths',
      description:
        'Jalur Pendaftaran: public listing, student selection, and admin CRUD (create, update, delete, toggle status)',
    },
    {
      name: 'Jurusan (Faculty & Major)',
      description:
        'Faculty and Major management: public dropdown endpoints (no auth) and admin CRUD for faculties and majors. Majors are connected to Class, Lecturer, and Course.',
    },
    {
      name: 'KRS',
      description:
        'Kartu Rencana Studi (KRS): view and manage the student course plan for the active academic term',
    },
  ],
  paths: {
    // ── System ─────────────────────────────────────────────────────────────
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: {
          200: {
            description: 'Server is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    timestamp: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },

    // ── Authentication (BetterAuth) ────────────────────────────────────────
    '/auth/request-verification': {
      post: {
        summary: 'Request email verification OTP',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { email: { type: 'string', format: 'email' } },
                required: ['email'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Verification code sent' },
          400: { description: 'Bad request' },
        },
      },
    },
    '/auth/verify-code': {
      post: {
        summary: 'Verify email code',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  code: { type: 'string' },
                },
                required: ['email', 'code'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Email verified' },
          400: { description: 'Bad request' },
        },
      },
    },
    '/api/auth/sign-up/email': {
      post: {
        summary: 'Register new user (BetterAuth)',
        description: 'Creates a new user account via BetterAuth. Automatically provisions business records (user, registration, registration data, bill) via database hooks.',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  name: { type: 'string', description: 'Display name for the user' },
                  role: { type: 'string', enum: ['guest', 'student', 'lecturer'], description: 'User role (defaults to guest)' },
                },
                required: ['email', 'password', 'name'],
              },
            },
          },
        },
        responses: {
          200: {
            description: 'User registered and signed in successfully. Returns session token and user data.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string', description: 'Session token for BearerAuth' },
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        email: { type: 'string' },
                        name: { type: 'string' },
                        role: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Bad request (e.g. email already registered)' },
        },
      },
    },
    '/api/auth/sign-in/email': {
      post: {
        summary: 'User login (BetterAuth)',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
                required: ['email', 'password'],
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful. Returns session token and user data.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string', description: 'Session token for BearerAuth' },
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        email: { type: 'string' },
                        role: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/sign-out': {
      post: {
        summary: 'Sign out (BetterAuth)',
        description: 'Invalidates the current session. Requires a valid session token.',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Signed out successfully' },
        },
      },
    },
    '/api/auth/session': {
      get: {
        summary: 'Get current session (BetterAuth)',
        description: 'Returns the current authenticated session and user data.',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: {
            description: 'Session data',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    session: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        userId: { type: 'string' },
                        expiresAt: { type: 'string', format: 'date-time' },
                      },
                    },
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        email: { type: 'string' },
                        name: { type: 'string' },
                        role: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { description: 'No active session' },
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        summary: 'Request password reset email',
        description: 'Sends a password-reset link to the user\'s email. Always returns 200 to prevent user enumeration.',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email', description: 'The email address of the account' },
                  redirectTo: { type: 'string', description: 'Optional URL where the user will be redirected after clicking the reset link' },
                },
                required: ['email'],
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password reset email sent (if account exists)',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'If an account with that email exists, a password-reset link has been sent.' },
                  },
                },
              },
            },
          },
          400: { description: 'Email is required' },
        },
      },
    },
    '/auth/reset-password': {
      post: {
        summary: 'Reset password using token',
        description: 'Resets the user\'s password using the token received via the reset email link. Revokes all other sessions.',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  token: { type: 'string', description: 'The password-reset token from the email link' },
                  newPassword: { type: 'string', description: 'The new password (min 8 characters)' },
                },
                required: ['token', 'newPassword'],
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Password reset successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Password has been reset successfully' },
                  },
                },
              },
            },
          },
          400: { description: 'Token and new password are required' },
          401: { description: 'Invalid or expired token' },
        },
      },
    },
    '/auth/profile': {
      get: {
        summary: 'Get user profile',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'User profile data' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/auth/refresh-token': {
      post: {
        summary: 'Refresh authentication token',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Token refreshed' },
          401: { description: 'Unauthorized' },
        },
      },
    },

    // ── Student – Registration ──────────────────────────────────────────────
    '/auth/registration/sections': {
      get: {
        summary: 'Get registration sections',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'List of registration sections' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/auth/registration/section/{sectionId}': {
      get: {
        summary: 'Get specific registration section',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'sectionId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Section details' },
          404: { description: 'Section not found' },
        },
      },
    },
    '/auth/registration/section/{sectionId}/save': {
      post: {
        summary: 'Save registration section data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'sectionId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', properties: { data: { type: 'object' } } },
            },
          },
        },
        responses: {
          200: { description: 'Data saved successfully' },
          400: { description: 'Bad request' },
        },
      },
    },

    // ── User profile ────────────────────────────────────────────────────────
    '/user/profile': {
      get: {
        summary: 'Get user profile details',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'User profile' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/user/phone': {
      put: {
        summary: 'Update phone number',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { phoneNumber: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Phone updated' },
          400: { description: 'Bad request' },
        },
      },
    },
    '/user/profile-picture': {
      post: {
        summary: 'Upload profile picture',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: { profilePicture: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Profile picture uploaded' },
          400: { description: 'Bad request' },
        },
      },
      get: {
        summary: 'Get profile picture',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Profile picture' },
          404: { description: 'Not found' },
        },
      },
      delete: {
        summary: 'Delete profile picture',
        tags: ['Authentication'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Picture deleted' },
          404: { description: 'Not found' },
        },
      },
    },

    // ── Personal / Admission data ───────────────────────────────────────────
    '/admissiondata/{type}': {
      get: {
        summary: 'Get personal/admission data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'type', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Personal data' },
          401: { description: 'Unauthorized' },
        },
      },
      put: {
        summary: 'Update personal/admission data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'type', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: { type: 'object', properties: { data: { type: 'object' } } },
            },
          },
        },
        responses: {
          200: { description: 'Data updated' },
          400: { description: 'Bad request' },
        },
      },
    },
    '/admissiondata/locked': {
      get: {
        summary: 'Get personal data lock status',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Lock status' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/admissiondata/lock': {
      put: {
        summary: 'Lock personal data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Data locked' },
          400: { description: 'Bad request' },
        },
      },
    },
    '/admissiondata/unlock': {
      put: {
        summary: 'Unlock personal data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { 
            description: 'Data unlocked successfully',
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
                        success: { type: 'boolean' },
                        message: { type: 'string' },
                        isLocked: { type: 'boolean' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Registration data is not locked' },
          404: { description: 'Registration not found' },
        },
      },
    },
    '/admissiondata/generate-pdf': {
      post: {
        summary: 'Generate PDF of personal data',
        tags: ['Student – Registration'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'PDF generated' },
          400: { description: 'Bad request' },
        },
      },
    },

    // ── Admin – Registration Management ────────────────────────────────────
    '/admin/registrations': {
      get: {
        summary: 'Get all registrations',
        tags: ['Admin – Registration Management'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'List of registrations' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/admin/registrations/{id}': {
      get: {
        summary: 'Get registration details',
        tags: ['Admin – Registration Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Registration details' },
          404: { description: 'Not found' },
        },
      },
    },

    // ── Admin – Payment Management ──────────────────────────────────────────
    '/api/payment-registration': {
      get: {
        summary: 'Get payment records',
        tags: ['Admin – Payment Management'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'List of payments' },
          401: { description: 'Unauthorized' },
        },
      },
    },

    // ── Admin – Lecture Management ──────────────────────────────────────────
    '/admin/lectures': {
      get: {
        summary: 'List all lectures',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'semester', in: 'query', schema: { type: 'integer' } },
          { name: 'recordStatus', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'List of lectures with pagination' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Create a new lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  code: { type: 'string' },
                  description: { type: 'string' },
                  semester: { type: 'integer' },
                  credits: { type: 'integer' },
                },
                required: ['name'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Lecture created successfully' },
          400: { description: 'Bad request' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/admin/lectures/{id}': {
      get: {
        summary: 'Get lecture details',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecture details' },
          404: { description: 'Lecture not found' },
          401: { description: 'Unauthorized' },
        },
      },
      put: {
        summary: 'Update lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  code: { type: 'string' },
                  description: { type: 'string' },
                  semester: { type: 'integer' },
                  credits: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Lecture updated successfully' },
          400: { description: 'Bad request' },
          404: { description: 'Lecture not found' },
        },
      },
      delete: {
        summary: 'Delete lecture (soft delete)',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecture deleted successfully' },
          404: { description: 'Lecture not found' },
        },
      },
    },
    '/admin/lectures/{id}/lecturers': {
      get: {
        summary: 'List lecturers assigned to lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'List of lecturers' },
          404: { description: 'Lecture not found' },
        },
      },
      post: {
        summary: 'Assign lecturer to lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { lecturerId: { type: 'integer' } },
                required: ['lecturerId'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Lecturer assigned successfully' },
          404: { description: 'Lecture or lecturer not found' },
          409: { description: 'Lecturer already assigned' },
        },
      },
    },
    '/admin/lectures/{id}/lecturers/{lecturerId}': {
      delete: {
        summary: 'Remove lecturer from lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'lecturerId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecturer removed successfully' },
          404: { description: 'Lecturer not found in lecture' },
        },
      },
    },
    '/admin/lectures/{id}/students': {
      get: {
        summary: 'List students in lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 50 } },
        ],
        responses: {
          200: { description: 'List of students with pagination' },
          404: { description: 'Lecture not found' },
        },
      },
      post: {
        summary: 'Add student to lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { studentId: { type: 'integer' } },
                required: ['studentId'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Student added successfully' },
          404: { description: 'Lecture or student not found' },
          409: { description: 'Student already enrolled' },
        },
      },
    },
    '/admin/lectures/{id}/students/{studentId}': {
      delete: {
        summary: 'Remove student from lecture',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'studentId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Student removed successfully' },
          404: { description: 'Student not found in lecture' },
        },
      },
    },
    '/admin/lectures/{id}/attendance': {
      get: {
        summary: 'Get lecture attendance records',
        tags: ['Admin – Lecture Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 50 } },
        ],
        responses: {
          200: { description: 'Attendance records' },
          404: { description: 'Lecture not found' },
        },
      },
    },

    // ── Admin – User Management ─────────────────────────────────────────────
    '/admin/users': {
      get: {
        summary: 'List all users',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'role', in: 'query', schema: { type: 'string' } },
          { name: 'recordStatus', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'List of users with pagination' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Create a new user account (admin)',
        description: 'Admin creates a new user account with a password set by the admin. A welcome email with the credentials is sent to the user. If the role is set to "student", a Student record is automatically created.',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: {
                    type: 'string',
                    format: 'email',
                    description: 'Email address for the new user',
                  },
                  name: {
                    type: 'string',
                    description: 'Display name for the new user',
                  },
                  password: {
                    type: 'string',
                    minLength: 8,
                    description: 'Password for the new user (minimum 8 characters)',
                  },
                  role: {
                    type: 'string',
                    enum: ['guest', 'calon_mahasiswa', 'student', 'assistant_lecturer', 'lecturer', 'admin'],
                    default: 'guest',
                    description: 'Role to assign (defaults to guest)',
                  },
                },
                required: ['email', 'name', 'password'],
              },
            },
          },
        },
        responses: {
          201: {
            description: 'User created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'User created successfully' },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer' },
                        email: { type: 'string' },
                        name: { type: 'string' },
                        role: { type: 'string' },
                        recordStatus: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Missing required fields (email, name, or password) or invalid role' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden — admin role required' },
          409: { description: 'A user with this email already exists' },
        },
      },
    },
    '/admin/users/{id}': {
      get: {
        summary: 'Get user details',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'User details' },
          404: { description: 'User not found' },
        },
      },
      delete: {
        summary: 'Delete a user account',
        description: 'Permanently deletes a non-admin user. Reassigns audit FK references (createdBy/updatedBy) to the requesting admin before deletion. Admins cannot delete other admins or themselves.',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'User deleted successfully' },
          400: { description: 'Invalid user ID' },
          403: { description: 'Cannot delete an admin account or your own account' },
          404: { description: 'User not found' },
        },
      },
    },
    '/admin/users/{id}/role': {
      patch: {
        summary: 'Change user role',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  role: {
                    type: 'string',
                    enum: ['guest', 'calon_mahasiswa', 'student', 'assistant_lecturer', 'lecturer', 'admin'],
                  },
                },
                required: ['role'],
              },
            },
          },
        },
        responses: {
          200: { description: 'User role updated' },
          400: { description: 'Invalid role' },
          404: { description: 'User not found' },
        },
      },
    },
    '/admin/users/{id}/status': {
      patch: {
        summary: 'Activate or deactivate user',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  recordStatus: { type: 'string', enum: ['active', 'inactive'] },
                },
                required: ['recordStatus'],
              },
            },
          },
        },
        responses: {
          200: { description: 'User status updated' },
          400: { description: 'Invalid status' },
          404: { description: 'User not found' },
        },
      },
    },
    '/admin/users/{id}/reset-password': {
      post: {
        summary: 'Reset user password',
        tags: ['Admin – User Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Password reset email sent' },
          404: { description: 'User not found' },
          422: { description: 'User has no credential account' },
        },
      },
    },

    // ── Admin – Lecturer Management ─────────────────────────────────────────
    '/admin/lecturers': {
      get: {
        summary: 'List all lecturers',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'faculty', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'List of lecturers with pagination' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Create a new lecturer account',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  fullName: { type: 'string' },
                  nip: { type: 'string' },
                  nik: { type: 'string' },
                  phoneNumber: { type: 'string' },
                  faculty: { type: 'string' },
                  course: { type: 'string' },
                  academics: { type: 'string' },
                  tempPassword: { type: 'string' },
                },
                required: ['email', 'fullName', 'nip', 'nik', 'phoneNumber', 'faculty', 'course', 'academics'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Lecturer created successfully' },
          400: { description: 'Missing required fields' },
          409: { description: 'Email already registered' },
        },
      },
    },
    '/admin/lecturers/{id}': {
      get: {
        summary: 'Get lecturer details',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecturer details' },
          404: { description: 'Lecturer not found' },
        },
      },
      put: {
        summary: 'Update lecturer profile',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  fullName: { type: 'string' },
                  nip: { type: 'string' },
                  nik: { type: 'string' },
                  phoneNumber: { type: 'string' },
                  faculty: { type: 'string' },
                  course: { type: 'string' },
                  academics: { type: 'string' },
                  status: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Lecturer updated successfully' },
          404: { description: 'Lecturer not found' },
        },
      },
    },
    '/admin/lecturers/{id}/deactivate': {
      patch: {
        summary: 'Deactivate lecturer',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecturer deactivated' },
          404: { description: 'Lecturer not found' },
        },
      },
    },
    '/admin/lecturers/{id}/reactivate': {
      patch: {
        summary: 'Reactivate lecturer',
        tags: ['Admin – Lecturer Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Lecturer reactivated' },
          404: { description: 'Lecturer not found' },
        },
      },
    },

    // ── Lecturer – Assistant Lecturer Assignment ────────────────────────────
    '/lecturer/assistants': {
      get: {
        summary: 'List all assistant lecturers',
        tags: ['Lecturer – Assistant Lecturer Assignment'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'List of assistant lecturers' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/lecturer/assistants/assign': {
      post: {
        summary: 'Assign student as assistant lecturer',
        tags: ['Lecturer – Assistant Lecturer Assignment'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { studentUserId: { type: 'integer' } },
                required: ['studentUserId'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Student assigned as assistant lecturer' },
          400: { description: 'Invalid student ID' },
          404: { description: 'Student not found' },
          422: { description: 'Student is not eligible for assignment' },
        },
      },
    },
    '/lecturer/assistants/remove': {
      delete: {
        summary: 'Remove assistant lecturer role from user',
        tags: ['Lecturer – Assistant Lecturer Assignment'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { studentUserId: { type: 'integer' } },
                required: ['studentUserId'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Assistant lecturer role removed' },
          400: { description: 'Invalid student ID' },
          404: { description: 'User not found' },
          422: { description: 'User is not an assistant lecturer' },
        },
      },
    },

    // ── Course Management ───────────────────────────────────────────────────
    '/courses': {
      post: {
        summary: 'Create a new course',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  classId: { type: 'integer', description: 'ID of the class this course belongs to' },
                },
                required: ['title', 'classId'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Course created successfully' },
          400: { description: 'Bad request' },
          404: { description: 'Class not found' },
        },
      },
      get: {
        summary: 'List courses',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'classId', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'List of courses with pagination' },
        },
      },
    },
    '/courses/{id}': {
      get: {
        summary: 'Get course details with assignments',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Course details' },
          404: { description: 'Course not found' },
        },
      },
      put: {
        summary: 'Update course',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Course updated' },
          404: { description: 'Course not found' },
        },
      },
      delete: {
        summary: 'Delete course (soft delete)',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Course deleted' },
          404: { description: 'Course not found' },
        },
      },
    },
    '/courses/student/my-courses': {
      get: {
        summary: 'Get enrolled courses (student)',
        description: 'Returns all courses for classes the authenticated student is enrolled in',
        tags: ['Course Management'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'List of enrolled courses' },
          404: { description: 'Student record not found' },
        },
      },
    },

    // ── Course Materials ─────────────────────────────────────────────────────
    '/materials': {
      post: {
        summary: 'Create a new material',
        description:
          'Creates a course material for the given course. Admin/lecturer only. Accepts an optional file upload (multipart/form-data) or an external fileUrl.',
        tags: ['Course Materials'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  courseId: { type: 'integer', description: 'ID of the course this material belongs to' },
                  description: { type: 'string' },
                  file: { type: 'string', format: 'binary', description: 'Optional material file to upload' },
                },
                required: ['title', 'courseId'],
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  courseId: { type: 'integer', description: 'ID of the course this material belongs to' },
                  description: { type: 'string' },
                  fileUrl: { type: 'string', description: 'Optional external URL to the material file' },
                },
                required: ['title', 'courseId'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Material created successfully' },
          400: { description: 'Bad request (missing title or courseId)' },
          404: { description: 'Course not found or inactive' },
        },
      },
    },
    '/materials/course/{courseId}': {
      get: {
        summary: 'List materials for a course',
        tags: ['Course Materials'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'List of materials with pagination' },
          400: { description: 'Invalid course ID' },
          404: { description: 'Course not found' },
        },
      },
    },
    '/materials/{id}': {
      get: {
        summary: 'Get a single material',
        tags: ['Course Materials'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Material details' },
          400: { description: 'Invalid material ID' },
          404: { description: 'Material not found' },
        },
      },
      put: {
        summary: 'Update material details',
        description:
          'Updates a material. Admin/lecturer only. Accepts an optional replacement file upload (multipart/form-data).',
        tags: ['Course Materials'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  file: { type: 'string', format: 'binary', description: 'Optional replacement file to upload' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  fileUrl: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Material updated successfully' },
          400: { description: 'Invalid material ID' },
          404: { description: 'Material not found' },
        },
      },
      delete: {
        summary: 'Delete a material (soft delete)',
        tags: ['Course Materials'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Material deleted successfully' },
          400: { description: 'Invalid material ID' },
          404: { description: 'Material not found' },
        },
      },
    },

    // ── Assignment Management ────────────────────────────────────────────────
    '/assignments': {
      post: {
        summary: 'Create a new assignment',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  courseId: { type: 'integer' },
                  dueDate: { type: 'string', format: 'date-time' },
                  maxScore: { type: 'integer' },
                },
                required: ['title', 'courseId'],
              },
            },
          },
        },
        responses: {
          201: { description: 'Assignment created' },
          400: { description: 'Bad request' },
          404: { description: 'Course not found' },
        },
      },
    },
    '/assignments/course/{courseId}': {
      get: {
        summary: 'List assignments for a course',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'List of assignments' },
          404: { description: 'Course not found' },
        },
      },
    },
    '/assignments/{id}': {
      get: {
        summary: 'Get assignment details',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Assignment details' },
          404: { description: 'Assignment not found' },
        },
      },
      put: {
        summary: 'Update assignment',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  dueDate: { type: 'string', format: 'date-time', nullable: true },
                  maxScore: { type: 'integer', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Assignment updated' },
          404: { description: 'Assignment not found' },
        },
      },
      delete: {
        summary: 'Delete assignment (soft delete)',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Assignment deleted' },
          404: { description: 'Assignment not found' },
        },
      },
    },
    '/assignments/{id}/submissions': {
      get: {
        summary: 'List submissions for an assignment (admin/lecturer)',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 50 } },
        ],
        responses: {
          200: { description: 'List of submissions' },
          404: { description: 'Assignment not found' },
        },
      },
    },
    '/assignments/submissions/{submissionId}/grade': {
      patch: {
        summary: 'Grade a submission (admin/lecturer)',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'submissionId', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  score: { type: 'integer', minimum: 0 },
                  feedback: { type: 'string' },
                },
                required: ['score'],
              },
            },
          },
        },
        responses: {
          200: { description: 'Submission graded' },
          400: { description: 'Invalid score' },
          404: { description: 'Submission not found' },
        },
      },
    },
    '/assignments/{id}/submit': {
      post: {
        summary: 'Submit assignment (student)',
        description: 'Student submits work for an assignment. Supports resubmission. Can include text content and/or a file upload.',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: false,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  content: { type: 'string', description: 'Text content of the submission' },
                  file: { type: 'string', format: 'binary', description: 'File attachment' },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  content: { type: 'string' },
                  fileUrl: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Assignment submitted' },
          400: { description: 'Deadline passed' },
          403: { description: 'Student not enrolled' },
          404: { description: 'Assignment or student not found' },
        },
      },
    },
    '/assignments/{id}/my-submission': {
      get: {
        summary: 'View own submission (student)',
        tags: ['Assignment Management'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Submission data (or null if not submitted)' },
          404: { description: 'Student not found' },
        },
      },
    },

    // ── Admission Paths (Jalur Pendaftaran) ───────────────────────────────────

    '/admission-paths/active': {
      get: {
        summary: 'Get all active admission paths (public)',
        tags: ['Admission Paths'],
        responses: {
          200: {
            description: 'List of active admission paths',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'integer' },
                      name: { type: 'string', example: 'REGULER' },
                      description: { type: 'string', nullable: true },
                      startDate: { type: 'string', format: 'date-time' },
                      endDate: { type: 'string', format: 'date-time' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },

    '/admission-paths/select': {
      post: {
        summary: 'Student selects an admission path',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['admissionPathId'],
                properties: {
                  admissionPathId: { type: 'integer', description: 'ID of the admission path to select' },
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
          400: { description: 'Path not active, out of date range, or already selected' },
          404: { description: 'Admission path not found' },
        },
      },
    },

    '/admission-paths/selected': {
      get: {
        summary: 'Get the admission path selected by the current student',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: {
            description: 'Selected admission path',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    admissionPathId: { type: 'integer' },
                    name: { type: 'string' },
                    description: { type: 'string' },
                  },
                },
              },
            },
          },
          404: { description: 'No admission path selected' },
        },
      },
    },

    '/admission-paths/': {
      get: {
        summary: 'Admin: list all admission paths (paginated)',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'skip', in: 'query', schema: { type: 'integer', default: 0 } },
          { name: 'take', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: {
          200: {
            description: 'Paginated list of admission paths',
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
                          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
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
        },
      },
      post: {
        summary: 'Admin: create a new admission path',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'startDate', 'endDate'],
                properties: {
                  name: { type: 'string', example: 'REGULER' },
                  description: { type: 'string' },
                  startDate: { type: 'string', format: 'date-time', example: '2025-07-01T00:00:00Z' },
                  endDate: { type: 'string', format: 'date-time', example: '2025-08-15T00:00:00Z' },
                  status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'], default: 'INACTIVE' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Admission path created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    data: {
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
                },
              },
            },
          },
          400: { description: 'Missing required fields or invalid dates' },
          401: { description: 'Unauthorized' },
        },
      },
    },

    '/admission-paths/{id}': {
      put: {
        summary: 'Admin: update an admission path',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  startDate: { type: 'string', format: 'date-time' },
                  endDate: { type: 'string', format: 'date-time' },
                  status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Admission path updated successfully' },
          400: { description: 'Invalid dates or status value' },
          404: { description: 'Admission path not found' },
        },
      },
      delete: {
        summary: 'Admin: delete an admission path',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Admission path deleted' },
          404: { description: 'Admission path not found' },
          409: { description: 'Cannot delete — students are enrolled in this path' },
        },
      },
    },

    '/admission-paths/{id}/status': {
      patch: {
        summary: 'Admin: toggle admission path status (ACTIVE / INACTIVE)',
        tags: ['Admission Paths'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Status updated successfully' },
          400: { description: 'Invalid status value' },
          404: { description: 'Admission path not found' },
        },
      },
    },

    // ── Jurusan: Public Dropdowns ─────────────────────────────────────────────

    '/jurusan/public/faculties': {
      get: {
        summary: 'List all faculties with their majors (public — no auth required)',
        tags: ['Jurusan (Faculty & Major)'],
        responses: {
          200: {
            description: 'List of faculties with nested majors',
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
                          name: { type: 'string', example: 'Fakultas Teknik' },
                          majors: {
                            type: 'array',
                            items: {
                              type: 'object',
                              properties: {
                                id: { type: 'integer' },
                                name: { type: 'string', example: 'Teknik Informatika' },
                              },
                            },
                          },
                        },
                      },
                    },
                    total: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
    },

    '/jurusan/public/majors': {
      get: {
        summary: 'List all majors, optionally filtered by faculty (public — no auth required)',
        tags: ['Jurusan (Faculty & Major)'],
        parameters: [
          { name: 'facultyId', in: 'query', schema: { type: 'integer' }, description: 'Filter by faculty ID' },
        ],
        responses: {
          200: {
            description: 'List of majors with faculty info',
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
                          name: { type: 'string', example: 'Teknik Informatika' },
                          facultyId: { type: 'integer' },
                          faculty: {
                            type: 'object',
                            properties: {
                              id: { type: 'integer' },
                              name: { type: 'string' },
                            },
                          },
                        },
                      },
                    },
                    total: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
    },

    // ── Jurusan: Admin — Faculty CRUD ─────────────────────────────────────────

    '/jurusan/faculties': {
      get: {
        summary: 'Admin: list all faculties with their majors',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'List of faculties' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Admin: create a new faculty',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Fakultas Teknik' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Faculty created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer' },
                        name: { type: 'string' },
                        majors: { type: 'array', items: { type: 'object' } },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'name is required' },
          401: { description: 'Unauthorized' },
        },
      },
    },

    '/jurusan/faculties/{id}': {
      get: {
        summary: 'Admin: get faculty details with majors',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Faculty details' },
          404: { description: 'Faculty not found' },
        },
      },
      put: {
        summary: 'Admin: update faculty name',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Faculty updated' },
          400: { description: 'Name cannot be empty' },
          404: { description: 'Faculty not found' },
        },
      },
      delete: {
        summary: 'Admin: delete faculty (only if it has no majors)',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Faculty deleted' },
          404: { description: 'Faculty not found' },
          409: { description: 'Cannot delete — faculty has majors' },
        },
      },
    },

    // ── Jurusan: Admin — Major CRUD ───────────────────────────────────────────

    '/jurusan/majors': {
      get: {
        summary: 'Admin: list all majors (optionally filtered by facultyId)',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'facultyId', in: 'query', schema: { type: 'integer' }, description: 'Filter by faculty' },
        ],
        responses: {
          200: { description: 'List of majors with faculty info' },
          401: { description: 'Unauthorized' },
        },
      },
      post: {
        summary: 'Admin: create a new major (jurusan)',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'facultyId'],
                properties: {
                  name: { type: 'string', example: 'Teknik Informatika' },
                  facultyId: { type: 'integer', description: 'ID of the faculty this major belongs to' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Major created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    data: {
                      type: 'object',
                      properties: {
                        id: { type: 'integer' },
                        name: { type: 'string' },
                        facultyId: { type: 'integer' },
                        faculty: {
                          type: 'object',
                          properties: {
                            id: { type: 'integer' },
                            name: { type: 'string' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'name and facultyId are required' },
          404: { description: 'Faculty not found' },
        },
      },
    },

    '/jurusan/majors/{id}': {
      get: {
        summary: 'Admin: get major details with linked lecturers and classes',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: {
            description: 'Major details',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'integer' },
                    name: { type: 'string' },
                    facultyId: { type: 'integer' },
                    faculty: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' } } },
                    lecturers: {
                      type: 'array',
                      items: { type: 'object', properties: { id: { type: 'integer' }, fullName: { type: 'string' }, nip: { type: 'string' }, status: { type: 'string' } } },
                    },
                    classes: {
                      type: 'array',
                      items: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' }, recordStatus: { type: 'string' } } },
                    },
                  },
                },
              },
            },
          },
          404: { description: 'Major not found' },
        },
      },
      put: {
        summary: 'Admin: update major name or faculty',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  facultyId: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Major updated' },
          400: { description: 'Name cannot be empty' },
          404: { description: 'Major or faculty not found' },
        },
      },
      delete: {
        summary: 'Admin: delete major (nullifies FK refs on lecturers and classes first)',
        tags: ['Jurusan (Faculty & Major)'],
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: { description: 'Major deleted' },
          404: { description: 'Major not found' },
        },
      },
    },

    // ── KRS ──────────────────────────────────────────────────────────────
    '/krs/my-krs': {
      get: {
        summary: 'Get my KRS (student)',
        description:
          'Returns the authenticated student\'s KRS for the active academic term, including all KRS items with course details.',
        tags: ['KRS'],
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'KRS data (may be empty if no KRS exists yet)' },
          404: { description: 'Student record not found' },
        },
      },
    },
    '/krs/enroll': {
      post: {
        summary: 'Enroll a course into KRS (student)',
        description:
          'Adds a course to the student\'s KRS for the active term. Auto-creates the KRS in draft status if none exists. Blocked when KRS is already APPROVED.',
        tags: ['KRS'],
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['courseId'],
                properties: {
                  courseId: {
                    type: 'integer',
                    description: 'ID of the course to add',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Course added to KRS' },
          400: { description: 'Invalid or missing courseId' },
          403: { description: 'Student not enrolled in the course\'s class' },
          404: { description: 'No active term or course not found' },
          409: { description: 'Course already in KRS or KRS is approved' },
        },
      },
    },
  },
};
