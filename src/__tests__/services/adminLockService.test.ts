// ============================================================
// Tests: services/adminLockService.ts  (mocked repository)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../repositories/registrationRepository.js', () => ({
  default: {
    findRegistrationsByIds: vi.fn(),
    lockRegistrations: vi.fn(),
  },
}));

import adminLockService from '../../services/adminLockService.js';
import registrationRepository from '../../repositories/registrationRepository.js';
import { AppError } from '../../middleware/errorHandler.js';

const mockRepo = registrationRepository as any;

describe('AdminLockService.lockRegistrations', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 403 when caller is not admin', async () => {
    await expect(
      adminLockService.lockRegistrations([1], { role: 'student' }),
    ).rejects.toThrow(AppError);
    await expect(
      adminLockService.lockRegistrations([1], { role: 'student' }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('should throw 400 when ids array is empty', async () => {
    await expect(
      adminLockService.lockRegistrations([], { role: 'admin' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('should throw 404 when no registrations found', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([]);

    await expect(
      adminLockService.lockRegistrations([999], { role: 'admin' }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should lock registrations and return count', async () => {
    mockRepo.findRegistrationsByIds.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    mockRepo.lockRegistrations.mockResolvedValue(2);

    const result = await adminLockService.lockRegistrations([1, 2], { role: 'admin' });

    expect(result.success).toBe(true);
    expect(result.lockedCount).toBe(2);
    expect(result.requestedIds).toEqual([1, 2]);
    expect(mockRepo.lockRegistrations).toHaveBeenCalledWith([1, 2]);
  });
});
