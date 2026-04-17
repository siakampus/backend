import dotenv from 'dotenv';
import { createRequire } from 'module';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { PrismaClient } from '../generated/prisma/index.js';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';
import { createCorsOptions } from './utils/cors.js';
dotenv.config();
const require = createRequire(import.meta.url);
const express = require('express');
const cors = require('cors');
const app = express();
const prisma = new PrismaClient();
const PORT = parseInt(process.env.PORT || '3000', 10);
const corsOptions = createCorsOptions();
// CORS middleware
app.use(cors(corsOptions));
app.options('/{*any}', cors(corsOptions));
// ---------------------------------------------------------------
// BetterAuth handler — MUST be mounted before express.json()
// Handles: /api/auth/sign-in/email, /api/auth/sign-up/email,
//          /api/auth/sign-out, /api/auth/session, /api/auth/ok
// Express v5 wildcard syntax: /{*any}
// ---------------------------------------------------------------
app.all('/api/auth/{*any}', toNodeHandler(auth));
// Middleware (after BetterAuth)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve static files from the "uploads" directory
app.use('/uploads', express.static('uploads'));
// Swagger configuration with inline API documentation
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Backend SIA API',
            version: '2.0.0',
            description: 'Student Information System API for registration, authentication, and payment management',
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
        },
        tags: [
            {
                name: 'Authentication',
                description: 'Login, register, email verification, student verification, refresh token, and user profile',
            },
            {
                name: 'Student – Registration',
                description: 'Student registration process: section-based data, personal data, file uploads, and PDF generation',
            },
            {
                name: 'Admin – Registration Management',
                description: 'Admin endpoints for managing student registrations: list, details, validation, feedback, results, and locking',
            },
            {
                name: 'Admin – Payment Management',
                description: 'Admin endpoints for managing user payments: list, details, confirmation, and proof file downloads',
            },
            {
                name: 'System',
                description: 'System health and monitoring',
            },
        ],
        paths: {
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
                                    properties: {
                                        email: { type: 'string', format: 'email' },
                                    },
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
            '/auth/register': {
                post: {
                    summary: 'Register new user',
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
                                        role: {
                                            type: 'string',
                                            enum: ['guest', 'student', 'lecturer'],
                                        },
                                    },
                                    required: ['email', 'password', 'role'],
                                },
                            },
                        },
                    },
                    responses: {
                        201: { description: 'User registered successfully' },
                        400: { description: 'Bad request' },
                    },
                },
            },
            '/auth/login': {
                post: {
                    summary: 'User login',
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
                        200: { description: 'Login successful' },
                        401: { description: 'Invalid credentials' },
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
                        {
                            name: 'sectionId',
                            in: 'path',
                            required: true,
                            schema: { type: 'integer' },
                        },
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
                        {
                            name: 'sectionId',
                            in: 'path',
                            required: true,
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
                                        data: { type: 'object' },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        200: { description: 'Data saved successfully' },
                        400: { description: 'Bad request' },
                    },
                },
            },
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
                                    properties: {
                                        phoneNumber: { type: 'string' },
                                    },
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
                                    properties: {
                                        profilePicture: { type: 'string', format: 'binary' },
                                    },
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
            '/admissiondata/{type}': {
                get: {
                    summary: 'Get personal/admission data',
                    tags: ['Student – Registration'],
                    security: [{ BearerAuth: [] }],
                    parameters: [
                        {
                            name: 'type',
                            in: 'path',
                            required: true,
                            schema: { type: 'string' },
                        },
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
                        {
                            name: 'type',
                            in: 'path',
                            required: true,
                            schema: { type: 'string' },
                        },
                    ],
                    requestBody: {
                        required: true,
                        content: {
                            'multipart/form-data': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        data: { type: 'object' },
                                    },
                                },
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
                        {
                            name: 'id',
                            in: 'path',
                            required: true,
                            schema: { type: 'integer' },
                        },
                    ],
                    responses: {
                        200: { description: 'Registration details' },
                        404: { description: 'Not found' },
                    },
                },
            },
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
        },
    },
    apis: [], // Can be populated later with route files
};
const swaggerSpec = swaggerJsdoc(swaggerOptions);
// Swagger UI setup
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Health check endpoint
app.get('/health', (_req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        routes: {
            auth: '/auth',
            health: '/health',
        },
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
const shouldStartServer = process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true';
if (shouldStartServer) {
    app.listen(PORT, '0.0.0.0', () => {
        const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
        console.log('Server Started Successfully!');
        console.log(`Server running on: ${baseUrl}`);
        console.log(`API Documentation: ${baseUrl}/api-docs`);
    });
}
export default app;
