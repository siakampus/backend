import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import fs from 'fs';
import path from 'path';
import authController from '../src/controller/authcontrollers.js';
import personalDataController from '../src/controller/personalDataController.js';
import prisma from '../src/utils/prisma.js';
import mongoose from 'mongoose';
import { File, connectToMongoDB } from '../src/utils/mongodb.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/*
 * MongoDB Setup for Testing:
 * To run MongoDB tests, ensure MongoDB is running without authentication:
 * docker run -d -p 27017:27017 --name mongodb-test mongo:latest
 *
 * Or configure MongoDB with authentication and update MONGODB_URI in .env:
 * MONGODB_URI=mongodb://username:password@localhost:27017/backend-test?authSource=admin
 */

// jest.mock('bcrypt');

const app = express();
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use('/auth', authController);

app.use('/personaldata', (req, res, next) => {
  const mockUserId = req.headers['x-test-user-id'];
  if (!mockUserId) {
    return res.status(401).json({ error: 'No token provided' });
  }
  req.user = { id: parseInt(mockUserId, 10) };
  next();
}, personalDataController);

describe('Personal Data API Endpoints', () => {
  const testEmail = `personaldata-test-${Date.now()}@example.com`;
  const testPassword = 'TestPass123';
  let testUser;
  let testRegistration;
  let testRegistrationData;
  let mongoFileId;
  let uploadedKtpPath;
  let uploadedKkPath;

  beforeAll(async () => {
    await connectToMongoDB();

    const verifyResponse = await request(app)
      .post('/auth/request-verification')
      .send({ email: testEmail });

    const pendingReg = await prisma.pendingRegistration.findUnique({
      where: { email: testEmail },
    });

    await request(app)
      .post('/auth/verify-code')
      .send({ email: testEmail, code: pendingReg.verificationCode });

    await request(app)
      .post('/auth/register')
      .send({
        email: testEmail,
        token: pendingReg.verificationCode,
        password: testPassword,
        confirmPassword: testPassword,
        fullName: 'Test User',
        nik: '1234567890123456',
        nationality: 'Indonesian',
        placeOfBirth: 'Jakarta',
        dateOfBirth: '2000-01-01',
        gender: 'male',
        motherName: 'Test Mother',
        phoneNumber: '081234567890',
      });

    testUser = await prisma.user.findUnique({ where: { email: testEmail } });
    testRegistration = await prisma.registration.findUnique({
      where: { userId: testUser.id },
    });
    testRegistrationData = await prisma.registrationData.findFirst({
      where: { registrationId: testRegistration.id },
    });
  }, 30000);

  afterAll(async () => {
    try {
      if (uploadedKtpPath && fs.existsSync(uploadedKtpPath)) {
        fs.unlinkSync(uploadedKtpPath);
      }
      if (uploadedKkPath && fs.existsSync(uploadedKkPath)) {
        fs.unlinkSync(uploadedKkPath);
      }
      if (mongoFileId) {
        await File.findByIdAndDelete(mongoFileId);
      }
      await prisma.registrationData.deleteMany({
        where: { registration: { user: { email: testEmail } } },
      });
      await prisma.registration.deleteMany({
        where: { user: { email: testEmail } },
      });
      await prisma.user.deleteMany({ where: { email: testEmail } });
      await prisma.pendingRegistration.deleteMany({ where: { email: testEmail } });

      await prisma.$disconnect();
      await mongoose.connection.close();
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }, 30000);

  describe('GET /personaldata/:type', () => {
    it('should fetch personal data (type=1)', async () => {
      const response = await request(app)
        .get('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('type', 1);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('nik', '1234567890123456');
      expect(response.body.data).toHaveProperty('fullName', 'Test User');
      expect(response.body.data).toHaveProperty('nationality', 'Indonesian');
      expect(response.body.data).toHaveProperty('birthPlace', 'Jakarta');
      expect(response.body.data).toHaveProperty('gender', 'male');
      expect(response.body.data).toHaveProperty('motherName', 'Test Mother');
      expect(response.body.data).toHaveProperty('countryOrigin');
    });

    it('should fetch contact data (type=2) including email from User table', async () => {
      const response = await request(app)
        .get('/personaldata/2')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('type', 2);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('email', testEmail);
      expect(response.body.data).toHaveProperty('phoneNumber', '081234567890');
    });

    it('should fetch document data (type=3) from MongoDB', async () => {
      const fileDoc = new File({
        kk_file_path: '/uploads/kk-test.pdf',
        ktp_file_path: '/uploads/ktp-test.pdf',
      });
      await fileDoc.save();
      mongoFileId = fileDoc._id.toString();

      await prisma.registrationData.update({
        where: { id: testRegistrationData.id },
        data: { filesSchemaId: mongoFileId },
      });

      const response = await request(app)
        .get('/personaldata/3')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('type', 3);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('kk_file_path', '/uploads/kk-test.pdf');
      expect(response.body.data).toHaveProperty('ktp_file_path', '/uploads/ktp-test.pdf');
    });

    it('should return 400 for invalid type', async () => {
      const response = await request(app)
        .get('/personaldata/99')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Invalid type parameter');
    });

    it('should return 401 when no user id provided', async () => {
      const response = await request(app)
        .get('/personaldata/1');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error', 'No token provided');
    });
  });

  describe('PUT /personaldata/:type', () => {
    it('should update personal data (type=1)', async () => {
      const response = await request(app)
        .put('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString())
        .send({
          fullName: 'Updated Test User',
          addressOrigin: 'Jl. Test No. 123',
          countryOrigin: 'Indonesia',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Data updated successfully');
      expect(response.body.data).toHaveProperty('fullName', 'Updated Test User');
      expect(response.body.data).toHaveProperty('addressOrigin', 'Jl. Test No. 123');
      expect(response.body.data).toHaveProperty('countryOrigin', 'Indonesia');
    });

    it('should update contact data (type=2)', async () => {
      const response = await request(app)
        .put('/personaldata/2')
        .set('x-test-user-id', testUser.id.toString())
        .send({
          phoneNumber: '089999999999',
          whatsappNumber: '089999999999',
          telegramUsername: '@testuser',
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Data updated successfully');
      expect(response.body.data).toHaveProperty('phoneNumber', '089999999999');
      expect(response.body.data).toHaveProperty('whatsappNumber', '089999999999');
      expect(response.body.data).toHaveProperty('telegramUsername', '@testuser');
    });

    it('should upload files and update document data (type=3)', async () => {
      const ktpFilePath = path.join(__dirname, 'test-ktp.txt');
      fs.writeFileSync(ktpFilePath, 'dummy ktp file');

      const kkFilePath = path.join(__dirname, 'test-kk.txt');
      fs.writeFileSync(kkFilePath, 'dummy kk file');

      const response = await request(app)
        .put('/personaldata/3')
        .set('x-test-user-id', testUser.id.toString())
        .attach('ktp_file', ktpFilePath)
        .attach('kk_file', kkFilePath);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Data updated successfully');
      expect(response.body.data).toHaveProperty('ktp_file_path');
      expect(response.body.data).toHaveProperty('kk_file_path');

      uploadedKtpPath = response.body.data.ktp_file_path;
      uploadedKkPath = response.body.data.kk_file_path;

      expect(fs.existsSync(uploadedKtpPath)).toBe(true);
      expect(fs.existsSync(uploadedKkPath)).toBe(true);

      const updatedRegData = await prisma.registrationData.findUnique({
        where: { id: testRegistrationData.id },
      });
      expect(updatedRegData.filesSchemaId).toBeDefined();

      const fileDoc = await File.findById(updatedRegData.filesSchemaId);
      expect(fileDoc.ktp_file_path).toBe(uploadedKtpPath);
      expect(fileDoc.kk_file_path).toBe(uploadedKkPath);

      if (!mongoFileId) {
        mongoFileId = updatedRegData.filesSchemaId;
      }

      fs.unlinkSync(ktpFilePath);
      fs.unlinkSync(kkFilePath);
    });

    it('should return 400 for invalid type', async () => {
      const response = await request(app)
        .put('/personaldata/99')
        .set('x-test-user-id', testUser.id.toString())
        .send({ fullName: 'Test' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Invalid type parameter');
    });

    it('should return 400 for empty request body', async () => {
      const response = await request(app)
        .put('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString())
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Invalid request');
    });

    it('should return 401 when no user id provided', async () => {
      const response = await request(app)
        .put('/personaldata/1')
        .send({ fullName: 'Test' });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error', 'No token provided');
    });
  });

  describe('PUT /personaldata/lock', () => {
    it('should lock personal data', async () => {
      const response = await request(app)
        .put('/personaldata/lock')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Personal data locked successfully');
    });

    it('should prevent updating personal data after lock', async () => {
      await prisma.registration.update({
        where: { userId: testUser.id },
        data: { isPersonalDataLocked: false },
      });

      const preLockResponse = await request(app)
        .put('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString())
        .send({ addressOrigin: 'Address Before Lock' });

      expect(preLockResponse.status).toBe(200);

      const lockResponse = await request(app)
        .put('/personaldata/lock')
        .set('x-test-user-id', testUser.id.toString());

      expect(lockResponse.status).toBe(200);

      const postLockResponse = await request(app)
        .put('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString())
        .send({ addressOrigin: 'Address After Lock' });

      expect(postLockResponse.status).toBe(500);
      expect(postLockResponse.body).toHaveProperty('error', 'Personal data is locked and cannot be edited');
    });
  });
});
