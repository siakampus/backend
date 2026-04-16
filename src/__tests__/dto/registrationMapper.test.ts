// ============================================================
// Tests: dto/registrationMapper.ts
// ============================================================
import { describe, it, expect } from 'vitest';
import registrationMapper from '../../dto/registrationMapper.js';

const baseData = {
  fullName: 'Alice Smith',
  nik: '1234567890123456',
  dateOfBirth: new Date('2000-01-01'),
  gender: 'female',
  programChoice1Faculty: 'Engineering',
  programChoice1Major: 'Computer Science',
  feedback: null,
  createdAt: new Date('2024-01-01'),
};

const baseRegistration = {
  id: 1,
  registrationData: baseData,
  status: 'pending',
  isLocked: false,
};

describe('RegistrationMapper.toListDTO', () => {
  it('should map registration to ListDTO correctly', () => {
    const dto = registrationMapper.toListDTO(baseRegistration as any);
    expect(dto.id).toBe(1);
    expect(dto.fullName).toBe('Alice Smith');
    expect(dto.status).toBe('pending');
    expect(dto.isLocked).toBe(false);
    expect(dto.feedback).toBeNull();
  });
});

describe('RegistrationMapper.toListResponse', () => {
  it('should produce paginated list response', () => {
    const result = registrationMapper.toListResponse(
      [baseRegistration as any],
      { skip: 0, take: 10, total: 1 },
    );
    expect(result.data).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
    expect(result.pagination.hasMore).toBe(false);
  });

  it('should set hasMore = true when more items exist', () => {
    const result = registrationMapper.toListResponse(
      [baseRegistration as any],
      { skip: 0, take: 1, total: 5 },
    );
    expect(result.pagination.hasMore).toBe(true);
  });
});

describe('RegistrationMapper.toDetailDTO', () => {
  it('should return null when no data', () => {
    const reg = { ...baseRegistration, registrationData: null };
    const dto = registrationMapper.toDetailDTO(reg as any);
    expect(dto).toBeNull();
  });

  it('should map all fields correctly', () => {
    const dto = registrationMapper.toDetailDTO(baseRegistration as any);
    expect(dto).not.toBeNull();
    expect(dto!.fullName).toBe('Alice Smith');
    expect(dto!.programChoice1Faculty).toBe('Engineering');
    expect(dto!.status).toBe('pending');
  });
});

describe('RegistrationMapper.toFeedbackDTO', () => {
  it('should map feedback data correctly', () => {
    const feedbackData = { id: 1, feedback: 'Needs review', feedbackBy: 42 };
    const dto = registrationMapper.toFeedbackDTO(feedbackData);
    expect(dto.id).toBe(1);
    expect(dto.feedback).toBe('Needs review');
    expect(dto.feedbackBy).toBe(42);
  });
});
