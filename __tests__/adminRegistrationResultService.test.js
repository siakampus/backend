import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const mockRegistrationRepository = {
  findRegistrationForResult: jest.fn(),
  updateRegistrationStatus: jest.fn(),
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

const { default: adminRegistrationResultService } = await import('../src/services/adminRegistrationResultService.js');

describe('AdminRegistrationResultService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('updateRegistrationResult', () => {
    const mockUser = { id: 1, role: 'admin' };
    const registrationId = 1;

    it('should successfully update registration result to ACCEPTED when result is true', async () => {
      const mockRegistration = {
        id: 1,
        status: null,
        isLocked: true,
        isValidated: true,
      };

      const mockUpdatedRegistration = {
        id: 1,
        status: 'ACCEPTED',
      };

      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(mockRegistration);
      mockRegistrationRepository.updateRegistrationStatus.mockResolvedValue(mockUpdatedRegistration);

      const result = await adminRegistrationResultService.updateRegistrationResult(
        registrationId,
        true,
        mockUser
      );

      expect(mockRegistrationRepository.findRegistrationForResult).toHaveBeenCalledWith(registrationId);
      expect(mockRegistrationRepository.updateRegistrationStatus).toHaveBeenCalledWith(registrationId, 'ACCEPTED');
      expect(result).toEqual(mockUpdatedRegistration);
    });

    it('should successfully update registration result to REJECTED when result is false', async () => {
      const mockRegistration = {
        id: 1,
        status: null,
        isLocked: true,
        isValidated: true,
      };

      const mockUpdatedRegistration = {
        id: 1,
        status: 'REJECTED',
      };

      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(mockRegistration);
      mockRegistrationRepository.updateRegistrationStatus.mockResolvedValue(mockUpdatedRegistration);

      const result = await adminRegistrationResultService.updateRegistrationResult(
        registrationId,
        false,
        mockUser
      );

      expect(mockRegistrationRepository.findRegistrationForResult).toHaveBeenCalledWith(registrationId);
      expect(mockRegistrationRepository.updateRegistrationStatus).toHaveBeenCalledWith(registrationId, 'REJECTED');
      expect(result).toEqual(mockUpdatedRegistration);
    });

    it('should throw AppError 403 when user is not an admin', async () => {
      const nonAdminUser = { id: 2, role: 'user' };

      await expect(
        adminRegistrationResultService.updateRegistrationResult(registrationId, true, nonAdminUser)
      ).rejects.toThrow(new MockAppError('Only admin users can update registration results', 403));

      expect(mockRegistrationRepository.findRegistrationForResult).not.toHaveBeenCalled();
    });

    it('should throw AppError 404 when registration is not found', async () => {
      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(null);

      await expect(
        adminRegistrationResultService.updateRegistrationResult(registrationId, true, mockUser)
      ).rejects.toThrow(new MockAppError('Registration not found', 404));

      expect(mockRegistrationRepository.findRegistrationForResult).toHaveBeenCalledWith(registrationId);
      expect(mockRegistrationRepository.updateRegistrationStatus).not.toHaveBeenCalled();
    });

    it('should throw AppError 400 when registration is not locked', async () => {
      const mockRegistration = {
        id: 1,
        status: null,
        isLocked: false,
        isValidated: true,
      };

      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(mockRegistration);

      await expect(
        adminRegistrationResultService.updateRegistrationResult(registrationId, true, mockUser)
      ).rejects.toThrow(new MockAppError('Registration must be locked before setting result', 400));

      expect(mockRegistrationRepository.findRegistrationForResult).toHaveBeenCalledWith(registrationId);
      expect(mockRegistrationRepository.updateRegistrationStatus).not.toHaveBeenCalled();
    });

    it('should throw AppError 400 when registration is not validated', async () => {
      const mockRegistration = {
        id: 1,
        status: null,
        isLocked: true,
        isValidated: false,
      };

      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(mockRegistration);

      await expect(
        adminRegistrationResultService.updateRegistrationResult(registrationId, true, mockUser)
      ).rejects.toThrow(new MockAppError('Registration must be validated before setting result', 400));

      expect(mockRegistrationRepository.findRegistrationForResult).toHaveBeenCalledWith(registrationId);
      expect(mockRegistrationRepository.updateRegistrationStatus).not.toHaveBeenCalled();
    });

    it('should throw AppError 400 when registration is neither locked nor validated', async () => {
      const mockRegistration = {
        id: 1,
        status: null,
        isLocked: false,
        isValidated: false,
      };

      mockRegistrationRepository.findRegistrationForResult.mockResolvedValue(mockRegistration);

      await expect(
        adminRegistrationResultService.updateRegistrationResult(registrationId, true, mockUser)
      ).rejects.toThrow(new MockAppError('Registration must be locked before setting result', 400));
    });
  });
});

