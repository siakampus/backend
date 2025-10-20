import { describe, it, expect, jest } from '@jest/globals';
import {
  validatePagination,
  validateRegistrationFilters,
} from '../src/middleware/validation.js';

describe('Validation Middleware', () => {
  describe('validatePagination', () => {
    it('should validate correct pagination parameters', () => {
      const req = { query: { skip: '10', take: '20' } };
      const res = {};
      const next = jest.fn();

      validatePagination(req, res, next);

      expect(req.pagination).toEqual({ skip: 10, take: 20 });
      expect(next).toHaveBeenCalled();
    });

    it('should use default values when not provided', () => {
      const req = { query: {} };
      const res = {};
      const next = jest.fn();

      validatePagination(req, res, next);

      expect(req.pagination).toEqual({ skip: 0, take: 10 });
      expect(next).toHaveBeenCalled();
    });

    it('should reject negative skip', () => {
      const req = { query: { skip: '-5', take: '10' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      validatePagination(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });

    it('should reject take greater than 100', () => {
      const req = { query: { skip: '0', take: '150' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };
      const next = jest.fn();

      validatePagination(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('validateRegistrationFilters', () => {
    it('should extract filters from query', () => {
      const req = {
        query: {
          status: 'approved',
          programChoice1Faculty: 'Engineering',
        },
      };
      const res = {};
      const next = jest.fn();

      validateRegistrationFilters(req, res, next);

      expect(req.filters).toEqual({
        status: 'approved',
        programChoice1Faculty: 'Engineering',
      });
      expect(next).toHaveBeenCalled();
    });

    it('should handle missing filters', () => {
      const req = { query: {} };
      const res = {};
      const next = jest.fn();

      validateRegistrationFilters(req, res, next);

      expect(req.filters).toEqual({});
      expect(next).toHaveBeenCalled();
    });
  });
});
