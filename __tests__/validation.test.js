import { describe, it, expect } from '@jest/globals';
import {
  validateEmail,
  validatePassword,
  validateRequiredField,
  validatePasswordMatch,
  validateToken,
  validateRegistrationInput,
  ValidationError,
} from '../src/utils/validation.js';

describe('Validation Utils', () => {
  describe('validateEmail', () => {
    it('should return true for valid email', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name+tag@example.co.uk')).toBe(true);
    });

    it('should return false for invalid email', () => {
      expect(validateEmail('invalid')).toBe(false);
      expect(validateEmail('invalid@')).toBe(false);
      expect(validateEmail('@example.com')).toBe(false);
      expect(validateEmail('invalid@example')).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('should return true for valid password', () => {
      expect(validatePassword('12345678')).toBe(true);
      expect(validatePassword('SecurePass123')).toBe(true);
    });

    it('should return false for short password', () => {
      expect(validatePassword('1234567')).toBe(false);
      expect(validatePassword('short')).toBe(false);
    });

    it('should return false for empty password', () => {
      expect(validatePassword('')).toBe(false);
      expect(validatePassword(null)).toBe(false);
      expect(validatePassword(undefined)).toBe(false);
    });
  });

  describe('validateRequiredField', () => {
    it('should not throw for valid values', () => {
      expect(() => validateRequiredField('value', 'Field')).not.toThrow();
      expect(() => validateRequiredField('  value  ', 'Field')).not.toThrow();
      expect(() => validateRequiredField(123, 'Field')).not.toThrow();
    });

    it('should throw ValidationError for empty string', () => {
      expect(() => validateRequiredField('', 'Field')).toThrow(ValidationError);
      expect(() => validateRequiredField('   ', 'Field')).toThrow(ValidationError);
    });

    it('should throw ValidationError for null or undefined', () => {
      expect(() => validateRequiredField(null, 'Field')).toThrow(ValidationError);
      expect(() => validateRequiredField(undefined, 'Field')).toThrow(ValidationError);
    });

    it('should include field name in error message', () => {
      try {
        validateRequiredField('', 'Email');
      } catch (error) {
        expect(error.message).toContain('Email');
      }
    });
  });

  describe('validatePasswordMatch', () => {
    it('should not throw for matching passwords', () => {
      expect(() => validatePasswordMatch('password', 'password')).not.toThrow();
    });

    it('should throw ValidationError for mismatched passwords', () => {
      expect(() => validatePasswordMatch('password1', 'password2')).toThrow(ValidationError);
      expect(() => validatePasswordMatch('password1', 'password2')).toThrow('do not match');
    });
  });

  describe('validateToken', () => {
    it('should not throw for valid token', () => {
      expect(() => validateToken('123456')).not.toThrow();
      expect(() => validateToken('abc-def-123')).not.toThrow();
    });

    it('should throw ValidationError for invalid token', () => {
      expect(() => validateToken('')).toThrow(ValidationError);
      expect(() => validateToken('   ')).toThrow(ValidationError);
      expect(() => validateToken(null)).toThrow(ValidationError);
      expect(() => validateToken(123)).toThrow(ValidationError);
    });
  });

  describe('validateRegistrationInput', () => {
    const validData = {
      email: 'test@example.com',
      token: '123456',
      password: 'Password123',
      confirmPassword: 'Password123',
      fullName: 'Test User',
    };

    it('should not throw for valid registration data', () => {
      expect(() => validateRegistrationInput(validData)).not.toThrow();
    });

    it('should throw for missing email', () => {
      const data = { ...validData, email: '' };
      expect(() => validateRegistrationInput(data)).toThrow(ValidationError);
      expect(() => validateRegistrationInput(data)).toThrow('Email is required');
    });

    it('should throw for invalid email format', () => {
      const data = { ...validData, email: 'invalid-email' };
      expect(() => validateRegistrationInput(data)).toThrow('Invalid email format');
    });

    it('should throw for missing password', () => {
      const data = { ...validData, password: '' };
      expect(() => validateRegistrationInput(data)).toThrow('Password is required');
    });

    it('should throw for short password', () => {
      const data = { ...validData, password: 'short', confirmPassword: 'short' };
      expect(() => validateRegistrationInput(data)).toThrow('at least 8 characters');
    });

    it('should throw for password mismatch', () => {
      const data = { ...validData, confirmPassword: 'DifferentPassword' };
      expect(() => validateRegistrationInput(data)).toThrow('do not match');
    });

    it('should throw for missing fullName', () => {
      const data = { ...validData, fullName: '' };
      expect(() => validateRegistrationInput(data)).toThrow('Full name is required');
    });

    it('should throw for missing token', () => {
      const data = { ...validData, token: '' };
      expect(() => validateRegistrationInput(data)).toThrow('Token');
    });
  });

  describe('Custom Error Classes', () => {
    it('ValidationError should have correct properties', () => {
      const error = new ValidationError('Test message');
      expect(error.name).toBe('ValidationError');
      expect(error.message).toBe('Test message');
      expect(error.statusCode).toBe(400);
    });
  });
});
