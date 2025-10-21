import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockRegistrationRepository = {
  findRegistrationById: jest.fn(),
  findLatestRegistrationDataById: jest.fn(),
  updateRegistrationDataFeedback: jest.fn(),
};

class MockAppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

await jest.unstable_mockModule('../src/repositories/registrationRepository.js', () => ({
  default: mockRegistrationRepository,
}));

await jest.unstable_mockModule('../src/middleware/errorHandler.js', () => ({
  AppError: MockAppError,
}));

const { default: adminFeedbackService } = await import('../src/services/adminFeedbackService.js');

describe('AdminFeedbackService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('provideFeedback', () => {
    it('should successfully provide feedback for a registration', async () => {
      const mockRegistration = {
        id: 1,
        userId: 10,
        status: 'pending',
        isLocked: false,
      };

      const mockLatestData = {
        id: 100,
        registrationId: 1,
        fullName: 'John Doe',
        feedback: null,
      };

      const mockUpdatedData = {
        id: 100,
        feedback: 'Please provide additional documents',
        feedbackBy: 10,
        registrationId: 1,
        feedbackUser: {
          email: 'admin@example.com',
        },
      };

      mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);
      mockRegistrationRepository.findLatestRegistrationDataById.mockResolvedValue(mockLatestData);
      mockRegistrationRepository.updateRegistrationDataFeedback.mockResolvedValue(mockUpdatedData);

      const result = await adminFeedbackService.provideFeedback(
        1,
        'Please provide additional documents',
        'admin@example.com'
      );

      expect(mockRegistrationRepository.findRegistrationById).toHaveBeenCalledWith(1);
      expect(mockRegistrationRepository.findLatestRegistrationDataById).toHaveBeenCalledWith(1);
      expect(mockRegistrationRepository.updateRegistrationDataFeedback).toHaveBeenCalledWith(
        100,
        'Please provide additional documents',
        10
      );
      expect(result).toEqual({
        id: 1,
        feedback: 'Please provide additional documents',
        feedbackBy: 'admin',
      });
    });

    it('should throw error when user email is not provided', async () => {
      await expect(
        adminFeedbackService.provideFeedback(1, 'Some feedback', null)
      ).rejects.toThrow('User email is required');

      await expect(
        adminFeedbackService.provideFeedback(1, 'Some feedback', '')
      ).rejects.toThrow('User email is required');
    });

    it('should throw error when registration is not found', async () => {
      mockRegistrationRepository.findRegistrationById.mockResolvedValue(null);

      await expect(
        adminFeedbackService.provideFeedback(999, 'Some feedback', 'admin@example.com')
      ).rejects.toThrow('Registration not found');

      expect(mockRegistrationRepository.findRegistrationById).toHaveBeenCalledWith(999);
    });

    it('should throw error when registration data is not found', async () => {
      const mockRegistration = {
        id: 1,
        userId: 10,
        status: 'pending',
      };

      mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);
      mockRegistrationRepository.findLatestRegistrationDataById.mockResolvedValue(null);

      await expect(
        adminFeedbackService.provideFeedback(1, 'Some feedback', 'admin@example.com')
      ).rejects.toThrow('Registration data not found');

      expect(mockRegistrationRepository.findLatestRegistrationDataById).toHaveBeenCalledWith(1);
    });

    it('should handle feedback with special characters', async () => {
      const mockRegistration = {
        id: 1,
        userId: 10,
        status: 'pending',
      };

      const mockLatestData = {
        id: 100,
        registrationId: 1,
      };

      const mockUpdatedData = {
        id: 100,
        feedback: 'Feedback: Please check "documents" & submit again.',
        feedbackBy: 10,
        registrationId: 1,
        feedbackUser: {
          email: 'reviewer@test.com',
        },
      };

      mockRegistrationRepository.findRegistrationById.mockResolvedValue(mockRegistration);
      mockRegistrationRepository.findLatestRegistrationDataById.mockResolvedValue(mockLatestData);
      mockRegistrationRepository.updateRegistrationDataFeedback.mockResolvedValue(mockUpdatedData);

      const result = await adminFeedbackService.provideFeedback(
        1,
        'Feedback: Please check "documents" & submit again.',
        'reviewer@test.com'
      );

      expect(result.feedback).toBe('Feedback: Please check "documents" & submit again.');
      expect(result.feedbackBy).toBe('reviewer');
    });
  });

  describe('extractNameFromEmail', () => {
    it('should extract name from valid email', () => {
      expect(adminFeedbackService.extractNameFromEmail('admin@domain.com')).toBe('admin');
      expect(adminFeedbackService.extractNameFromEmail('test.user@example.org')).toBe('test.user');
    });

    it('should handle email without @ symbol', () => {
      expect(adminFeedbackService.extractNameFromEmail('notanemail')).toBe('notanemail');
    });

    it('should handle email with multiple @ symbols', () => {
      expect(adminFeedbackService.extractNameFromEmail('user@name@domain.com')).toBe('user');
    });
  });
});

