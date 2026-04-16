// ============================================================
// Tests: dto/validationMapper.ts
// ============================================================
import { describe, it, expect } from 'vitest';
import validationMapper from '../../dto/validationMapper.js';

describe('ValidationMapper.toValidationResultDTO', () => {
  it('should map validated array and set success=true', () => {
    const validated = [{ id: 1 }, { id: 2 }];
    const result = validationMapper.toValidationResultDTO(validated);

    expect(result.success).toBe(true);
    expect(result.validated).toHaveLength(2);
    expect(result.validated[0]).toMatchObject({ id: 1, status: 'validated' });
    expect(result.message).toContain('2 registration(s)');
  });

  it('should set success=false when validated array is empty', () => {
    const result = validationMapper.toValidationResultDTO([]);
    expect(result.success).toBe(false);
    expect(result.message).toBe('No registrations were validated');
  });

  it('should include failed items when provided', () => {
    const validated = [{ id: 1 }];
    const failed = [{ id: 2, reason: 'Not locked' }];
    const result = validationMapper.toValidationResultDTO(validated, failed);

    expect(result.failed).toHaveLength(1);
    expect(result.failed![0]).toMatchObject({ id: 2, reason: 'Not locked' });
  });

  it('should not include failed when empty array', () => {
    const result = validationMapper.toValidationResultDTO([{ id: 1 }], []);
    expect(result.failed).toBeUndefined();
  });
});

describe('ValidationMapper.toValidationErrorDTO', () => {
  it('should create error DTO with failed items', () => {
    const result = validationMapper.toValidationErrorDTO(
      'Validation failed',
      [1, 2, 3],
      'Not eligible',
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe('Validation failed');
    expect(result.validated).toHaveLength(0);
    expect(result.failed).toHaveLength(3);
    expect(result.failed![0]).toMatchObject({ id: 1, reason: 'Not eligible' });
  });
});
