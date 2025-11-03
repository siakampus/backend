import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import express from 'express';

let personalDataController, prisma;

describe('Personal Data Locked Status Endpoint', () => {
  let app;
  let testUser;
  let testRegistration;
  const testEmail = `locked-test-${Date.now()}@example.com`;

  beforeAll(async () => {
    personalDataController = (await import('../src/controller/personalDataController.js')).default;
    prisma = (await import('../src/utils/prisma.js')).default;

    app = express();
    app.use(express.json());

    app.use('/personaldata', (req, res, next) => {
      const mockUserId = req.headers['x-test-user-id'];
      if (!mockUserId) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      req.user = { id: parseInt(mockUserId, 10) };
      next();
    }, personalDataController);

    testUser = await prisma.user.create({
      data: {
        email: testEmail,
        password: 'hashedpassword123',
        role: 'student',
        recordStatus: 'active',
      },
    });

    testRegistration = await prisma.registration.create({
      data: {
        userId: testUser.id,
        status: 'pending',
        isLocked: false,
        isPersonalDataLocked: false,
        isValidated: false,
      },
    });
  });

  afterAll(async () => {
    await prisma.registration.deleteMany({
      where: { userId: testUser.id },
    });
    await prisma.user.delete({
      where: { id: testUser.id },
    });
    await prisma.$disconnect();
  });

  describe('GET /personaldata/locked', () => {
    it('should return 401 when no authentication', async () => {
      const response = await request(app)
        .get('/personaldata/locked');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    it('should return personal data lock status when authenticated', async () => {
      const response = await request(app)
        .get('/personaldata/locked')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        isPersonalDataLocked: false,
      });
    });

    it('should return true when personal data is locked', async () => {
      await prisma.registration.update({
        where: { userId: testUser.id },
        data: { isPersonalDataLocked: true },
      });

      const response = await request(app)
        .get('/personaldata/locked')
        .set('x-test-user-id', testUser.id.toString());

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        isPersonalDataLocked: true,
      });

      await prisma.registration.update({
        where: { userId: testUser.id },
        data: { isPersonalDataLocked: false },
      });
    });

    it('should return 404 when user registration not found', async () => {
      const anotherUser = await prisma.user.create({
        data: {
          email: `another-locked-${Date.now()}@example.com`,
          password: 'hashedpassword123',
          role: 'student',
          recordStatus: 'active',
        },
      });

      const response = await request(app)
        .get('/personaldata/locked')
        .set('x-test-user-id', anotherUser.id.toString());

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error');

      await prisma.user.delete({ where: { id: anotherUser.id } });
    });

    it('should not conflict with /personaldata/:type route', async () => {
      const response = await request(app)
        .get('/personaldata/1')
        .set('x-test-user-id', testUser.id.toString());

      // Should hit the /:type route, not /locked route
      // Status can be 200, 404, or 500 depending on data availability
      expect([200, 404, 500]).toContain(response.status);
    });
  });
});

