import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockRegistrationRepository = {
  findRegistrationsByIds: jest.fn(),
  updateMultipleValidationStatus: jest.fn(),
};

await jest.unstable_mockModule('../src/repositories/registrationRepository.js', () => ({
  default: mockRegistrationRepository,
}));

const { default: validationService } = await import('../src/services/validationService.js');

describe('ValidationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validateRegistrations', () => {
    it('should successfully validate a single locked registration', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: true, isValidated: false, status: 'pending' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);
      mockRegistrationRepository.updateMultipleValidationStatus.mockResolvedValue({ count: 1 });

      const result = await validationService.validateRegistrations(1);

      expect(mockRegistrationRepository.findRegistrationsByIds).toHaveBeenCalledWith([1]);
      expect(mockRegistrationRepository.updateMultipleValidationStatus).toHaveBeenCalledWith([1], true);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Successfully validated 1 registration(s)');
      expect(result.validated).toHaveLength(1);
      expect(result.validated[0]).toEqual({ id: 1, status: 'validated' });
    });

    it('should successfully validate multiple locked registrations', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: true, isValidated: false, status: 'pending' },
        { id: 2, isLocked: true, isValidated: false, status: 'pending' },
        { id: 3, isLocked: true, isValidated: false, status: 'pending' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);
      mockRegistrationRepository.updateMultipleValidationStatus.mockResolvedValue({ count: 3 });

      const result = await validationService.validateRegistrations([1, 2, 3]);

      expect(mockRegistrationRepository.findRegistrationsByIds).toHaveBeenCalledWith([1, 2, 3]);
      expect(mockRegistrationRepository.updateMultipleValidationStatus).toHaveBeenCalledWith([1, 2, 3], true);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Successfully validated 3 registration(s)');
      expect(result.validated).toHaveLength(3);
    });

    it('should handle partial validation with mixed locked and unlocked registrations', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: true, isValidated: false, status: 'pending' },
        { id: 2, isLocked: false, isValidated: false, status: 'pending' },
        { id: 3, isLocked: true, isValidated: false, status: 'pending' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);
      mockRegistrationRepository.updateMultipleValidationStatus.mockResolvedValue({ count: 2 });

      const result = await validationService.validateRegistrations([1, 2, 3]);

      expect(mockRegistrationRepository.updateMultipleValidationStatus).toHaveBeenCalledWith([1, 3], true);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Successfully validated 2 registration(s)');
      expect(result.validated).toHaveLength(2);
      expect(result.failed).toBeDefined();
      expect(result.failed).toHaveLength(1);
      expect(result.failed[0]).toEqual({ id: 2, reason: 'Registration is not locked' });
    });

    it('should skip already validated registrations', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: true, isValidated: true, status: 'approved' },
        { id: 2, isLocked: true, isValidated: false, status: 'pending' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);
      mockRegistrationRepository.updateMultipleValidationStatus.mockResolvedValue({ count: 1 });

      const result = await validationService.validateRegistrations([1, 2]);

      expect(mockRegistrationRepository.updateMultipleValidationStatus).toHaveBeenCalledWith([2], true);
      expect(result.success).toBe(true);
      expect(result.message).toBe('Successfully validated 1 registration(s)');
      expect(result.validated).toHaveLength(1);
      expect(result.validated[0]).toEqual({ id: 2, status: 'validated' });
      expect(result.failed).toBeDefined();
      expect(result.failed[0]).toEqual({ id: 1, reason: 'Registration already validated' });
    });

    it('should return error when no IDs are provided', async () => {
      await expect(validationService.validateRegistrations([])).rejects.toThrow('No registration IDs provided');
    });

    it('should return error when no registrations found', async () => {
      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue([]);

      await expect(validationService.validateRegistrations([999])).rejects.toThrow('No registrations found');
    });

    it('should handle registration not found', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: true, isValidated: false, status: 'pending' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);
      mockRegistrationRepository.updateMultipleValidationStatus.mockResolvedValue({ count: 1 });

      const result = await validationService.validateRegistrations([1, 999]);

      expect(result.success).toBe(true);
      expect(result.validated).toHaveLength(1);
      expect(result.failed).toBeDefined();
      expect(result.failed.find((f) => f.id === 999)).toEqual({
        id: 999,
        reason: 'Registration not found',
      });
    });

    it('should return failure when all registrations are ineligible', async () => {
      const mockRegistrations = [
        { id: 1, isLocked: false, isValidated: false, status: 'pending' },
        { id: 2, isLocked: true, isValidated: true, status: 'approved' },
      ];

      mockRegistrationRepository.findRegistrationsByIds.mockResolvedValue(mockRegistrations);

      const result = await validationService.validateRegistrations([1, 2]);

      expect(mockRegistrationRepository.updateMultipleValidationStatus).not.toHaveBeenCalled();
      expect(result.success).toBe(false);
      expect(result.message).toBe('No registrations eligible for validation');
      expect(result.validated).toHaveLength(0);
      expect(result.failed).toHaveLength(2);
    });
  });
});
