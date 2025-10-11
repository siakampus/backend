import { describe, it, expect, afterEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import authController from '../src/controller/authcontrollers.js';
import prisma from '../src/utils/prisma.js';

// Create test app
const app = express();
app.use(express.json());
app.use('/auth', authController);

describe('Auth API Endpoints', () => {
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'TestPass123';
  let verificationCode;

  // Clean up after each test
  afterEach(async () => {
    // Clean up in reverse order
    await prisma.registrationData.deleteMany({ where: { registration: { user: { email: testEmail } } } });
    await prisma.registration.deleteMany({ where: { user: { email: testEmail } } });
    await prisma.pendingRegistration.deleteMany({ where: { email: testEmail } });
    await prisma.user.deleteMany({ where: { email: testEmail } });
  });

  describe('POST /auth/request-verification', () => {
    it('should request email verification successfully', async () => {
      const response = await request(app)
        .post('/auth/request-verification')
        .send({ email: testEmail })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Verification code sent');

      // In development, code is returned
      if (process.env.NODE_ENV === 'development' || response.body.verificationCode) {
        verificationCode = response.body.verificationCode;
        expect(verificationCode).toBeDefined();
      }

      // Verify pendingRegistration was created
      const pending = await prisma.pendingRegistration.findUnique({
        where: { email: testEmail },
      });
      expect(pending).toBeDefined();
      expect(pending.email).toBe(testEmail);
      expect(pending.isVerified).toBe(false);
      verificationCode = pending.verificationCode;
    });

    it('should reject request if email is already registered', async () => {
      // Create a user first
      await prisma.user.create({
        data: {
          email: testEmail,
          password: 'hashedpassword',
          role: 'guest',
          recordStatus: 'active',
        },
      });

      const response = await request(app)
        .post('/auth/request-verification')
        .send({ email: testEmail })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('already registered');
    });

    it('should reject request with invalid email format', async () => {
      const response = await request(app)
        .post('/auth/request-verification')
        .send({ email: 'invalid-email' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /auth/verify-code', () => {
    beforeEach(async () => {
      // Create a pending registration
      const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.pendingRegistration.create({
        data: {
          email: testEmail,
          verificationCode: '123456',
          codeExpiresAt,
          isVerified: false,
        },
      });
    });

    it('should verify email code successfully', async () => {
      const response = await request(app)
        .post('/auth/verify-code')
        .send({
          email: testEmail,
          code: '123456',
        })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('verified successfully');

      // Verify isVerified was updated
      const pending = await prisma.pendingRegistration.findUnique({
        where: { email: testEmail },
      });
      expect(pending.isVerified).toBe(true);
    });

    it('should reject invalid verification code', async () => {
      const response = await request(app)
        .post('/auth/verify-code')
        .send({
          email: testEmail,
          code: 'wrong-code',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid');
    });

    it('should reject expired verification code', async () => {
      // Update to expired code
      await prisma.pendingRegistration.update({
        where: { email: testEmail },
        data: {
          codeExpiresAt: new Date(Date.now() - 1000), // Expired 1 second ago
        },
      });

      const response = await request(app)
        .post('/auth/verify-code')
        .send({
          email: testEmail,
          code: '123456',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('expired');
    });

    it('should reject verification for non-existent email', async () => {
      const response = await request(app)
        .post('/auth/verify-code')
        .send({
          email: 'nonexistent@example.com',
          code: '123456',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /auth/register', () => {
    beforeEach(async () => {
      // Create a verified pending registration
      const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.pendingRegistration.create({
        data: {
          email: testEmail,
          verificationCode: '123456',
          codeExpiresAt,
          isVerified: true,
        },
      });
    });

    it('should register user successfully with all required fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        })
        .expect(201);

      expect(response.body).toHaveProperty('message', 'User registration successful');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data.user).toHaveProperty('email', testEmail);
      expect(response.body.data.user).toHaveProperty('role', 'guest');
      expect(response.body.data.registration).toHaveProperty('status', 'pending');
      expect(response.body.data.registrationData).toHaveProperty('fullName', 'Test User');

      // Verify user was created in database
      const user = await prisma.user.findUnique({
        where: { email: testEmail },
      });
      expect(user).toBeDefined();
      expect(user.role).toBe('guest');

      // Verify pending registration was deleted
      const pending = await prisma.pendingRegistration.findUnique({
        where: { email: testEmail },
      });
      expect(pending).toBeNull();
    });

    it('should register user with all optional fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'John Doe',
          nationality: 'Indonesian',
          nik: '1234567890123456',
          academicTitle: 'S.Kom',
          lastDiplomaName: 'Bachelor of Computer Science',
          placeOfBirth: 'Jakarta',
          dateOfBirth: '1995-05-15',
          gender: 'male',
          motherName: 'Jane Doe',
          phoneNumber: '+62812345678',
          whatsappNumber: '+62812345678',
          telegramNumber: '+62812345678',
          telegramUsername: '@johndoe',
          lineNumber: '+62812345678',
          lineId: 'johndoe123',
          checkDisclaimer: true,
        })
        .expect(201);

      expect(response.body.data.registrationData).toHaveProperty('fullName', 'John Doe');

      // Verify registration data was created with all fields
      const user = await prisma.user.findUnique({
        where: { email: testEmail },
        include: {
          registration: {
            include: {
              data: true,
            },
          },
        },
      });

      expect(user.registration.data).toHaveLength(1);
      const regData = user.registration.data[0];
      expect(regData.fullName).toBe('John Doe');
      expect(regData.nationality).toBe('Indonesian');
      expect(regData.nik).toBe('1234567890123456');
    });

    it('should reject registration with missing required fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          // Missing confirmPassword and fullName
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation error');
    });

    it('should reject registration with password mismatch', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: 'DifferentPassword123',
          fullName: 'Test User',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation error');
      expect(response.body.message).toContain('do not match');
    });

    it('should reject registration with short password', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: 'short',
          confirmPassword: 'short',
          fullName: 'Test User',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation error');
      expect(response.body.message).toContain('at least 8 characters');
    });

    it('should reject registration with invalid email format', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: 'invalid-email',
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation error');
      expect(response.body.message).toContain('Invalid email');
    });

    it('should reject registration with unverified email', async () => {
      // Update to unverified
      await prisma.pendingRegistration.update({
        where: { email: testEmail },
        data: { isVerified: false },
      });

      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Unauthorized');
      expect(response.body.message).toContain('not been verified');
    });

    it('should reject registration with wrong verification token', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: 'wrong-token',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Unauthorized');
      expect(response.body.message).toContain('Invalid verification code');
    });

    it('should reject registration if email already registered', async () => {
      // Create a user first
      await prisma.user.create({
        data: {
          email: testEmail,
          password: 'hashedpassword',
          role: 'guest',
          recordStatus: 'active',
        },
      });

      const response = await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        })
        .expect(409);

      expect(response.body).toHaveProperty('error', 'Conflict');
      expect(response.body.message).toContain('already registered');
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      // Create a verified pending registration and register a user
      const codeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.pendingRegistration.create({
        data: {
          email: testEmail,
          verificationCode: '123456',
          codeExpiresAt,
          isVerified: true,
        },
      });

      // Register the user
      await request(app)
        .post('/auth/register')
        .send({
          email: testEmail,
          token: '123456',
          password: testPassword,
          confirmPassword: testPassword,
          fullName: 'Test User',
        });
    });

    it('should login successfully with correct credentials', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
          captchaToken: 'dummy_captcha_token',
        })
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Login successful');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user).toHaveProperty('email', testEmail);
      expect(response.body.user).toHaveProperty('role', 'guest');
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should reject login with wrong password', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: testEmail,
          password: 'WrongPassword123',
          captchaToken: 'dummy_captcha_token',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Unauthorized');
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should reject login with non-existent email', async () => {
      const response = await request(app)
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: testPassword,
          captchaToken: 'dummy_captcha_token',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Unauthorized');
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should reject login for inactive user', async () => {
      // Update user to inactive
      await prisma.user.update({
        where: { email: testEmail },
        data: { recordStatus: 'inactive' },
      });

      const response = await request(app)
        .post('/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
          captchaToken: 'dummy_captcha_token',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error', 'Unauthorized');
      expect(response.body.message).toContain('not active');
    });
  });
});
