import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';

const mockAdminRegistrationResultService = {
  updateRegistrationResult: jest.fn(),
};

class MockAppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

await jest.unstable_mockModule('../src/services/adminRegistrationResultService.js', () => ({
  default: mockAdminRegistrationResultService,
}));

await jest.unstable_mockModule('../src/middleware/errorHandler.js', () => ({
  AppError: MockAppError,
  asyncHandler: (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  },
}));

await jest.unstable_mockModule('../src/middleware/auth.js', () => ({
  authenticateJWT: (req, res, next) => {
    req.user = { id: 1, role: 'admin' };
    next();
  },
}));

await jest.unstable_mockModule('../src/middleware/roleAuth.js', () => ({
  requireAdmin: (req, res, next) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    next();
  },
}));

const { default: adminRegistrationResultController } = await import('../src/controller/adminRegistrationResultController.js');

const app = express();
app.use(express.json());
app.use('/admin/registration', adminRegistrationResultController);
app.use((err, req, res, next) => {
  if (err instanceof MockAppError || (err.statusCode && err.isOperational)) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

describe('AdminRegistrationResultController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('PATCH /admin/registration/:id/result', () => {
    const registrationId = 1;
    const mockUpdatedRegistration = {
      id: 1,
      status: 'ACCEPTED',
      updatedAt: new Date('2025-10-22T10:30:00.000Z'),
    };

    it('should successfully update registration result to ACCEPTED', async () => {
      mockAdminRegistrationResultService.updateRegistrationResult.mockResolvedValue(mockUpdatedRegistration);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: true })
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Registration result updated successfully',
        data: {
          id: 1,
          status: 'ACCEPTED',
        },
      });

      expect(mockAdminRegistrationResultService.updateRegistrationResult).toHaveBeenCalledWith(
        registrationId,
        true,
        { id: 1, role: 'admin' }
      );
    });

    it('should successfully update registration result to REJECTED', async () => {
      const mockRejectedRegistration = {
        id: 1,
        status: 'REJECTED',
      };

      mockAdminRegistrationResultService.updateRegistrationResult.mockResolvedValue(mockRejectedRegistration);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: false })
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Registration result updated successfully',
        data: {
          id: 1,
          status: 'REJECTED',
        },
      });

      expect(mockAdminRegistrationResultService.updateRegistrationResult).toHaveBeenCalledWith(
        registrationId,
        false,
        { id: 1, role: 'admin' }
      );
    });

    it('should return 400 when isAccepted is not a boolean', async () => {
      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: 'invalid' })
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        message: 'isAccepted must be a boolean value',
      });

      expect(mockAdminRegistrationResultService.updateRegistrationResult).not.toHaveBeenCalled();
    });

    it('should return 400 when isAccepted is missing', async () => {
      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({})
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        message: 'isAccepted must be a boolean value',
      });

      expect(mockAdminRegistrationResultService.updateRegistrationResult).not.toHaveBeenCalled();
    });

    it('should return 404 when registration is not found', async () => {
      const error = new MockAppError('Registration not found', 404);
      mockAdminRegistrationResultService.updateRegistrationResult.mockRejectedValue(error);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: true })
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        message: 'Registration not found',
      });
    });

    it('should return 400 when registration is not locked', async () => {
      const error = new MockAppError('Registration must be locked before setting result', 400);
      mockAdminRegistrationResultService.updateRegistrationResult.mockRejectedValue(error);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: true })
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        message: 'Registration must be locked before setting result',
      });
    });

    it('should return 400 when registration is not validated', async () => {
      const error = new MockAppError('Registration must be validated before setting result', 400);
      mockAdminRegistrationResultService.updateRegistrationResult.mockRejectedValue(error);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: true })
        .expect(400);

      expect(response.body).toEqual({
        success: false,
        message: 'Registration must be validated before setting result',
      });
    });

    it('should return 403 when user is not an admin', async () => {
      const error = new MockAppError('Only admin users can update registration results', 403);
      mockAdminRegistrationResultService.updateRegistrationResult.mockRejectedValue(error);

      const response = await request(app)
        .patch(`/admin/registration/${registrationId}/result`)
        .send({ isAccepted: true })
        .expect(403);

      expect(response.body).toEqual({
        success: false,
        message: 'Only admin users can update registration results',
      });
    });

    it('should handle integer registration ID correctly', async () => {
      mockAdminRegistrationResultService.updateRegistrationResult.mockResolvedValue(mockUpdatedRegistration);

      await request(app)
        .patch('/admin/registration/123/result')
        .send({ isAccepted: true })
        .expect(200);

      expect(mockAdminRegistrationResultService.updateRegistrationResult).toHaveBeenCalledWith(
        123,
        true,
        { id: 1, role: 'admin' }
      );
    });
  });
});

