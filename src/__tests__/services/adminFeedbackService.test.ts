// ============================================================
// Tests: services/adminFeedbackService.ts  (mocked repository)
// ============================================================
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../repositories/registrationRepository.js', () => ({
  default: {
    findRegistrationById: vi.fn(),
    findLatestRegistrationDataById: vi.fn(),
    updateRegistrationDataFeedback: vi.fn(),
    updateRegistrationStatus: vi.fn(),
  },
}));

import adminFeedbackService from '../../services/adminFeedbackService.js';
import registrationRepository from '../../repositories/registrationRepository.js';
import { AppError } from '../../middleware/errorHandler.js';

const mockRepo = registrationRepository as any;

describe('AdminFeedbackService.provideFeedback', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('should throw 401 when userEmail is empty', async () => {
    await expect(
      adminFeedbackService.provideFeedback(1, 'feedback text', ''),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('should throw 404 when registration not found', async () => {
    mockRepo.findRegistrationById.mockResolvedValue(null);

    await expect(
      adminFeedbackService.provideFeedback(99, 'feedback', 'admin@test.com'),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should throw 404 when registration data not found', async () => {
    mockRepo.findRegistrationById.mockResolvedValue({ id: 1, userId: 10 });
    mockRepo.findLatestRegistrationDataById.mockResolvedValue(null);

    await expect(
      adminFeedbackService.provideFeedback(1, 'feedback', 'admin@test.com'),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('should update feedback and return result', async () => {
    mockRepo.findRegistrationById.mockResolvedValue({ id: 1, userId: 10 });
    mockRepo.findLatestRegistrationDataById.mockResolvedValue({ id: 5 });
    mockRepo.updateRegistrationDataFeedback.mockResolvedValue({ feedback: 'Good work' });
    mockRepo.updateRegistrationStatus.mockResolvedValue({});

    const result = await adminFeedbackService.provideFeedback(
      1,
      'Good work',
      'john.doe@example.com',
    );

    expect(result.id).toBe(1);
    expect(result.feedback).toBe('Good work');
    expect(result.feedbackBy).toBe('john.doe'); // extracted from email
    expect(mockRepo.updateRegistrationDataFeedback).toHaveBeenCalledWith(5, 'Good work', 10);
    expect(mockRepo.updateRegistrationStatus).toHaveBeenCalledWith(1, 'failed');
  });

  it('should extract name correctly from email with no @ character', async () => {
    mockRepo.findRegistrationById.mockResolvedValue({ id: 1, userId: 10 });
    mockRepo.findLatestRegistrationDataById.mockResolvedValue({ id: 5 });
    mockRepo.updateRegistrationDataFeedback.mockResolvedValue({ feedback: 'ok' });
    mockRepo.updateRegistrationStatus.mockResolvedValue({});

    // When email has no @, full email is used
    const result = await adminFeedbackService.provideFeedback(1, 'ok', 'adminuser');
    expect(result.feedbackBy).toBe('adminuser');
  });
});
