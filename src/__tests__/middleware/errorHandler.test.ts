// ============================================================
// Tests: middleware/errorHandler.ts
// ============================================================
import { describe, it, expect, vi } from 'vitest';
import { AppError, errorHandler, asyncHandler } from '../../middleware/errorHandler.js';
import type { Request, Response, NextFunction } from 'express';

const mockReq = () => ({} as Request);
const mockRes = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
};
const mockNext = () => vi.fn() as unknown as NextFunction;

describe('AppError', () => {
  it('should create an error with statusCode and isOperational', () => {
    const err = new AppError('Not found', 404);
    expect(err.message).toBe('Not found');
    expect(err.statusCode).toBe(404);
    expect(err.isOperational).toBe(true);
    expect(err).toBeInstanceOf(Error);
  });

  it('should be identifiable as an AppError instance', () => {
    const err = new AppError('Forbidden', 403);
    expect(err instanceof AppError).toBe(true);
  });
});

describe('errorHandler middleware', () => {
  it('should respond with statusCode and message for operational errors', () => {
    const err = new AppError('Bad Request', 400);
    const req = mockReq();
    const res = mockRes();
    const next = mockNext();

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Bad Request' }),
    );
  });

  it('should default to 500 for non-operational errors', () => {
    const err = new Error('Unexpected');
    const req = mockReq();
    const res = mockRes();
    const next = mockNext();

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Internal server error' }),
    );
  });
});

describe('asyncHandler', () => {
  it('should call next with error when async fn rejects', async () => {
    const next = vi.fn();
    const error = new Error('Async failure');
    const fn = async () => { throw error; };
    const wrapped = asyncHandler(fn);

    await wrapped(mockReq(), mockRes(), next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(error);
  });

  it('should not call next when async fn resolves', async () => {
    const next = vi.fn();
    const fn = async (_req: any, res: any) => { res.json({ ok: true }); };
    const wrapped = asyncHandler(fn);
    const res = mockRes();

    await wrapped(mockReq(), res, next as unknown as NextFunction);

    expect(next).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ ok: true });
  });
});
