// ============================================================
// Tests: middleware/roleAuth.ts
// ============================================================
import { describe, it, expect, vi } from 'vitest';
import { requireAdmin } from '../../middleware/roleAuth.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { Request, Response, NextFunction } from 'express';

const mockNext = () => vi.fn() as unknown as NextFunction;
const mockRes = () => ({} as Response);

describe('requireAdmin middleware', () => {
  it('should throw AppError 401 when no user on request', () => {
    const req: any = {};
    expect(() => requireAdmin(req, mockRes(), mockNext())).toThrowError(AppError);
    expect(() => requireAdmin(req, mockRes(), mockNext())).toThrow('Authentication required');
  });

  it('should throw AppError 403 when user is not admin', () => {
    const req: any = { user: { role: 'student' } };
    expect(() => requireAdmin(req, mockRes(), mockNext())).toThrowError(AppError);
    expect(() => requireAdmin(req, mockRes(), mockNext())).toThrow('Admin access required');
  });

  it('should call next when user is admin', () => {
    const req: any = { user: { role: 'admin' } };
    const next = mockNext();

    requireAdmin(req, mockRes(), next);

    expect(next).toHaveBeenCalled();
  });
});
