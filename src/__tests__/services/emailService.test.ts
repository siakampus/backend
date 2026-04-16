// ============================================================
// Tests: services/emailService.ts  (mocked nodemailer)
// ============================================================
import { describe, it, expect, vi } from 'vitest';

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: vi.fn().mockResolvedValue({
        messageId: 'test-message-id-123',
      }),
      verify: vi.fn().mockResolvedValue(true),
    })),
    createTestAccount: vi.fn().mockResolvedValue({
      user: 'test@ethereal.email',
      pass: 'testpass',
    }),
    getTestMessageUrl: vi.fn().mockReturnValue('https://ethereal.email/preview/123'),
  },
}));

import { sendVerificationEmail, isValidEmail, testEmailConnection } from '../../services/emailService.js';

describe('isValidEmail', () => {
  it('should return true for valid email', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('test.user+tag@domain.co.id')).toBe(true);
  });

  it('should return false for invalid email', () => {
    expect(isValidEmail('notanemail')).toBe(false);
    expect(isValidEmail('@nodomain.com')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('sendVerificationEmail', () => {
  it('should return success and messageId', async () => {
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';
    process.env.NODE_ENV = 'test';

    const result = await sendVerificationEmail('user@test.com', '123456');

    expect(result.success).toBe(true);
    expect(result.messageId).toBe('test-message-id-123');
  });
});

describe('testEmailConnection', () => {
  it('should return true on successful SMTP verify', async () => {
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';

    const result = await testEmailConnection();
    expect(result).toBe(true);
  });
});
