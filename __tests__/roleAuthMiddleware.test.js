import { describe, it, expect, jest } from '@jest/globals';

describe('Role Auth Middleware', () => {
  let requireAdmin, AppError;

  beforeAll(async () => {
    const errorModule = await import('../src/middleware/errorHandler.js');
    AppError = errorModule.AppError;
    const roleModule = await import('../src/middleware/roleAuth.js');
    requireAdmin = roleModule.requireAdmin;
  });

  describe('requireAdmin', () => {
    it('should allow admin users', () => {
      const req = { user: { id: 1, role: 'admin' } };
      const res = {};
      const next = jest.fn();

      requireAdmin(req, res, next);

      expect(next).toHaveBeenCalled();
    });

    it('should reject non-admin users', () => {
      const req = { user: { id: 2, role: 'student' } };
      const res = {};
      const next = jest.fn();

      expect(() => requireAdmin(req, res, next)).toThrow(AppError);
      expect(() => requireAdmin(req, res, next)).toThrow('Admin access required');
    });

    it('should reject unauthenticated users', () => {
      const req = {};
      const res = {};
      const next = jest.fn();

      expect(() => requireAdmin(req, res, next)).toThrow(AppError);
      expect(() => requireAdmin(req, res, next)).toThrow('Authentication required');
    });

    it('should throw 401 for unauthenticated', () => {
      const req = {};
      const res = {};
      const next = jest.fn();

      try {
        requireAdmin(req, res, next);
      } catch (error) {
        expect(error.statusCode).toBe(401);
      }
    });

    it('should throw 403 for non-admin', () => {
      const req = { user: { id: 2, role: 'student' } };
      const res = {};
      const next = jest.fn();

      try {
        requireAdmin(req, res, next);
      } catch (error) {
        expect(error.statusCode).toBe(403);
      }
    });
  });
});

