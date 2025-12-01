import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import express from 'express';

let adminLockController, prisma;

describe('Admin Unlock Endpoints', () => {
  let app;
  let adminUser;
  let studentUser;
  let registration;
  const studentEmail = `unlock-test-${Date.now()}@example.com`;
  const adminEmail = `unlock-admin-${Date.now()}@example.com`;

  beforeAll(async () => {
    adminLockController = (
      await import('../src/controller/adminLockController.js')
    ).default;
    prisma = (await import('../src/utils/prisma.js')).default;

    app = express();
    app.use(express.json());

    app.use(
      '/admin/registrations',
      (req, res, next) => {
        const mockUserId = req.headers['x-test-user-id'];
        const mockRole = req.headers['x-test-role'] || 'admin';
        if (!mockUserId) {
          return res.status(401).json({ error: 'Authentication required' });
        }
        if (mockRole !== 'admin') {
          return res.status(403).json({ error: 'Admin access required' });
        }
        req.user = { id: Number.parseInt(mockUserId, 10), role: mockRole };
        next();
      },
      adminLockController
    );

    adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        password: 'hashedpassword123',
        role: 'admin',
        recordStatus: 'active',
      },
    });

    studentUser = await prisma.user.create({
      data: {
        email: studentEmail,
        password: 'hashedpassword123',
        role: 'student',
        recordStatus: 'active',
      },
    });

    registration = await prisma.registration.create({
      data: {
        userId: studentUser.id,
        status: 'pending',
        isLocked: true,
        isPersonalDataLocked: true,
        isValidated: false,
      },
    });
  });

  afterAll(async () => {
    await prisma.registration.deleteMany({
      where: { userId: studentUser.id },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [adminUser.id, studentUser.id] } },
    });
    await prisma.$disconnect();
  });

  describe('PUT /admin/registrations/{userId}/unlock-registration', () => {
    it('should return 401 when no authentication', async () => {
      const response = await request(app).put(
        `/admin/registrations/${studentUser.id}/unlock-registration`
      );

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 403 when user is not admin', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-registration`)
        .set('x-test-user-id', studentUser.id.toString())
        .set('x-test-role', 'student');

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid user ID', async () => {
      const response = await request(app)
        .put('/admin/registrations/invalid-id/unlock-registration')
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 404 when registration not found', async () => {
      const response = await request(app)
        .put('/admin/registrations/99999/unlock-registration')
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error');
    });

    it('should unlock registration lock successfully', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-registration`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Unlock successful');
      expect(response.body).toHaveProperty('isLocked', false);
      expect(response.body).toHaveProperty('isPersonalDataLocked', true);

      const updated = await prisma.registration.findUnique({
        where: { userId: studentUser.id },
      });
      expect(updated.isLocked).toBe(false);
      expect(updated.isPersonalDataLocked).toBe(true);
    });

    it('should return false for isLocked after unlock', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-registration`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body.isLocked).toBe(false);
    });
  });

  describe('PUT /admin/registrations/{userId}/unlock-personal-data', () => {
    it('should return 401 when no authentication', async () => {
      const response = await request(app).put(
        `/admin/registrations/${studentUser.id}/unlock-personal-data`
      );

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 403 when user is not admin', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-personal-data`)
        .set('x-test-user-id', studentUser.id.toString())
        .set('x-test-role', 'student');

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid user ID', async () => {
      const response = await request(app)
        .put('/admin/registrations/invalid-id/unlock-personal-data')
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 404 when registration not found', async () => {
      const response = await request(app)
        .put('/admin/registrations/99999/unlock-personal-data')
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error');
    });

    it('should unlock personal data lock successfully', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-personal-data`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Unlock successful');
      expect(response.body).toHaveProperty('isPersonalDataLocked', false);
      expect(response.body).toHaveProperty('isLocked', false);

      const updated = await prisma.registration.findUnique({
        where: { userId: studentUser.id },
      });
      expect(updated.isPersonalDataLocked).toBe(false);
    });

    it('should return false for isPersonalDataLocked after unlock', async () => {
      const response = await request(app)
        .put(`/admin/registrations/${studentUser.id}/unlock-personal-data`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body.isPersonalDataLocked).toBe(false);
    });
  });

  describe('Integration Tests', () => {
    it('should independently unlock registration and personal data locks', async () => {
      const testUser = await prisma.user.create({
        data: {
          email: `integration-test-${Date.now()}@example.com`,
          password: 'hashedpassword123',
          role: 'student',
          recordStatus: 'active',
        },
      });

      const testRegistration = await prisma.registration.create({
        data: {
          userId: testUser.id,
          status: 'pending',
          isLocked: true,
          isPersonalDataLocked: true,
          isValidated: false,
        },
      });

      const unlockRegResponse = await request(app)
        .put(`/admin/registrations/${testUser.id}/unlock-registration`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(unlockRegResponse.status).toBe(200);
      expect(unlockRegResponse.body.isLocked).toBe(false);
      expect(unlockRegResponse.body.isPersonalDataLocked).toBe(true);

      const unlockDataResponse = await request(app)
        .put(`/admin/registrations/${testUser.id}/unlock-personal-data`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(unlockDataResponse.status).toBe(200);
      expect(unlockDataResponse.body.isLocked).toBe(false);
      expect(unlockDataResponse.body.isPersonalDataLocked).toBe(false);

      await prisma.registration.delete({
        where: { userId: testUser.id },
      });
      await prisma.user.delete({
        where: { id: testUser.id },
      });
    });

    it('should return correct lock statuses in response', async () => {
      const testUser = await prisma.user.create({
        data: {
          email: `status-test-${Date.now()}@example.com`,
          password: 'hashedpassword123',
          role: 'student',
          recordStatus: 'active',
        },
      });

      await prisma.registration.create({
        data: {
          userId: testUser.id,
          status: 'pending',
          isLocked: true,
          isPersonalDataLocked: false,
          isValidated: false,
        },
      });

      const response = await request(app)
        .put(`/admin/registrations/${testUser.id}/unlock-registration`)
        .set('x-test-user-id', adminUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        message: 'Unlock successful',
        isLocked: false,
        isPersonalDataLocked: false,
      });

      await prisma.registration.deleteMany({
        where: { userId: testUser.id },
      });
      await prisma.user.delete({
        where: { id: testUser.id },
      });
    });
  });
});

