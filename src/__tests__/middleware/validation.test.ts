// ============================================================
// Tests: middleware/validation.ts
// ============================================================
import { describe, it, expect, vi } from 'vitest';
import { validatePagination, validateRegistrationFilters } from '../../middleware/validation.js';
import type { Request, Response, NextFunction } from 'express';

const mockNext = () => vi.fn() as unknown as NextFunction;
const mockRes = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
};

describe('validatePagination', () => {
  it('should set pagination and call next with valid params', () => {
    const req: any = { query: { skip: '0', take: '10' } };
    const res = mockRes();
    const next = mockNext();

    validatePagination(req, res, next);

    expect(req.pagination).toEqual({ skip: 0, take: 10 });
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should use defaults when skip/take are absent', () => {
    const req: any = { query: {} };
    const res = mockRes();
    const next = mockNext();

    validatePagination(req, res, next);

    expect(req.pagination).toEqual({ skip: 0, take: 10 });
    expect(next).toHaveBeenCalled();
  });

  it('should reject negative skip', () => {
    const req: any = { query: { skip: '-1', take: '10' } };
    const res = mockRes();
    const next = mockNext();

    validatePagination(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject take > 100', () => {
    const req: any = { query: { skip: '0', take: '200' } };
    const res = mockRes();
    const next = mockNext();

    validatePagination(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject non-numeric skip', () => {
    const req: any = { query: { skip: 'abc', take: '10' } };
    const res = mockRes();
    const next = mockNext();

    validatePagination(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('validateRegistrationFilters', () => {
  it('should set empty filters when no query params', () => {
    const req: any = { query: {} };
    const res = mockRes();
    const next = mockNext();

    validateRegistrationFilters(req, res, next);

    expect(req.filters).toEqual({});
    expect(next).toHaveBeenCalled();
  });

  it('should set status filter when provided', () => {
    const req: any = { query: { status: 'pending' } };
    const res = mockRes();
    const next = mockNext();

    validateRegistrationFilters(req, res, next);

    expect(req.filters).toEqual({ status: 'pending' });
    expect(next).toHaveBeenCalled();
  });

  it('should set programChoice1Faculty filter when provided', () => {
    const req: any = { query: { programChoice1Faculty: 'Engineering' } };
    const res = mockRes();
    const next = mockNext();

    validateRegistrationFilters(req, res, next);

    expect(req.filters).toEqual({ programChoice1Faculty: 'Engineering' });
    expect(next).toHaveBeenCalled();
  });

  it('should set both filters when both provided', () => {
    const req: any = { query: { status: 'passed', programChoice1Faculty: 'Science' } };
    const res = mockRes();
    const next = mockNext();

    validateRegistrationFilters(req, res, next);

    expect(req.filters).toEqual({ status: 'passed', programChoice1Faculty: 'Science' });
  });
});
