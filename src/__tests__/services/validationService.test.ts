// ============================================================
// Tests: services/validationService.ts  (mocked repository)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the repository module BEFORE importing the service
vi.mock('../../repositories/registrationRepository.js', () => ({
  default: {
    findRegistrationsByIds: vi.fn(),
    updateRegistrationStatus: vi.fn(),
  },
}));

import validationService from '../../services/validationService.js';
import registrationRepository from '../../repositories/registrationRepository.js';

const mockRepo = registrationRepository as any;

describe('ValidationService.validateRegistrations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw when no registrations found', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([]);

    await expect(validationService.validateRegistrations([1])).rejects.toThrow(
      'No registrations found',
    );
  });

  it('should return failed when no registrations are locked', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 1, isLocked: false, status: 'pending' },
    ]);

    const result = await validationService.validateRegistrations([1]);

    expect(result.success).toBe(false);
    expect(result.validated).toHaveLength(0);
    expect(result.failed).toEqual(
      expect.arrayContaining([{ id: 1, reason: 'Registration is not locked' }]),
    );
  });

  it('should return failed when registration is already passed', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 1, isLocked: true, status: 'passed' },
    ]);

    const result = await validationService.validateRegistrations([1]);

    expect(result.success).toBe(false);
    expect(result.failed).toEqual(
      expect.arrayContaining([{ id: 1, reason: 'Registration already passed' }]),
    );
  });

  it('should validate locked pending registration successfully', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 1, isLocked: true, status: 'pending' },
    ]);
    mockRepo.updateRegistrationStatus.mockResolvedValue({ id: 1, status: 'passed' });

    const result = await validationService.validateRegistrations([1]);

    expect(result.success).toBe(true);
    expect(result.validated).toHaveLength(1);
    expect(result.validated[0]).toMatchObject({ id: 1 });
    expect(mockRepo.updateRegistrationStatus).toHaveBeenCalledWith(1, 'passed');
  });

  it('should handle mixed locked/unlocked registrations', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 1, isLocked: true, status: 'pending' },
      { id: 2, isLocked: false, status: 'pending' },
    ]);
    mockRepo.updateRegistrationStatus.mockResolvedValue({});

    const result = await validationService.validateRegistrations([1, 2]);

    expect(result.success).toBe(true);
    expect(result.validated).toHaveLength(1);
    expect(result.failed).toHaveLength(1);
    expect(result.failed![0]).toMatchObject({ id: 2, reason: 'Registration is not locked' });
  });

  it('should report not-found IDs in failed list', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 1, isLocked: true, status: 'pending' },
    ]);
    mockRepo.updateRegistrationStatus.mockResolvedValue({});

    const result = await validationService.validateRegistrations([1, 99]);

    expect(result.success).toBe(true);
    expect(result.failed).toEqual(
      expect.arrayContaining([{ id: 99, reason: 'Registration not found' }]),
    );
  });

  it('should accept a single number as input', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([
      { id: 5, isLocked: true, status: 'pending' },
    ]);
    mockRepo.updateRegistrationStatus.mockResolvedValue({});

    const result = await validationService.validateRegistrations(5);

    expect(result.success).toBe(true);
    expect(result.validated[0].id).toBe(5);
  });
});
