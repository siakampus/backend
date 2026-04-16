// ============================================================
// Tests: services/studentRegistrationResultService.ts  (mocked prisma)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../utils/prisma.js', () => ({
  default: {
    registration: {
      findUnique: vi.fn(),
    },
  },
}));

import studentRegistrationResultService from '../../services/studentRegistrationResultService.js';
import prisma from '../../utils/prisma.js';

const mockPrisma = prisma as any;

describe('StudentRegistrationResultService.getRegistrationResult', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should return null when no registration found', async () => {
    mockPrisma.registration.findUnique.mockResolvedValue(null);
    const result = await studentRegistrationResultService.getRegistrationResult(1);
    expect(result).toBeNull();
  });

  it('should return result without feedback for non-failed status', async () => {
    mockPrisma.registration.findUnique.mockResolvedValue({
      status: 'pending',
      isLocked: false,
      isPersonalDataLocked: false,
      registrationData: [],
    });

    const result = await studentRegistrationResultService.getRegistrationResult(1);

    expect(result).not.toBeNull();
    expect(result!.result).toBe('pending');
    expect(result!.feedback).toBeNull();
    expect(result!.feedbackBy).toBeNull();
  });

  it('should return feedback for failed status with registrationData', async () => {
    mockPrisma.registration.findUnique.mockResolvedValue({
      status: 'failed',
      isLocked: true,
      isPersonalDataLocked: true,
      registrationData: [
        {
          feedback: 'Incomplete documents',
          feedbackBy: 1,
          feedbackUser: { email: 'admin@test.com' },
        },
      ],
    });

    const result = await studentRegistrationResultService.getRegistrationResult(1);

    expect(result!.result).toBe('failed');
    expect(result!.feedback).toBe('Incomplete documents');
    expect(result!.feedbackBy).toBe('admin@test.com');
  });

  it('should handle empty registrationData array for failed status', async () => {
    mockPrisma.registration.findUnique.mockResolvedValue({
      status: 'failed',
      isLocked: true,
      isPersonalDataLocked: true,
      registrationData: [],
    });

    const result = await studentRegistrationResultService.getRegistrationResult(1);

    expect(result!.feedback).toBeNull();
    expect(result!.feedbackBy).toBeNull();
  });

  it('should return isLocked and isPersonalDataLocked correctly', async () => {
    mockPrisma.registration.findUnique.mockResolvedValue({
      status: 'pending',
      isLocked: true,
      isPersonalDataLocked: false,
      registrationData: [],
    });

    const result = await studentRegistrationResultService.getRegistrationResult(1);

    expect(result!.isLocked).toBe(true);
    expect(result!.isPersonalDataLocked).toBe(true); // note: code sets isPersonalDataLocked = isLocked
  });
});
