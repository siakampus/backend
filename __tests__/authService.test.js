import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Build a mock prisma client shape used by AuthService
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  pendingRegistration: {
    findUnique: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  registration: {
    create: jest.fn(),
  },
  registrationData: {
    create: jest.fn(),
  },
  $transaction: jest.fn(async (fn) => fn(mockPrisma)),
};

// Mock the prisma module used by AuthService BEFORE importing it
await jest.unstable_mockModule('../src/utils/prisma.js', () => ({ default: mockPrisma }));

// Now import the AuthService after prisma is mocked
const { default: authServiceModule, AuthService } = await import('../src/services/authService.js');
const authService = new AuthService(mockPrisma);

describe('AuthService (mocked prisma)', () => {
  const testEmail = 'service-test@example.com';
  const testPassword = 'TestPass123';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isEmailRegistered', () => {
    it('returns true if email is registered', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 1, email: testEmail });
      await expect(authService.isEmailRegistered(testEmail)).resolves.toBe(true);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({ where: { email: testEmail } });
    });

    it('returns false if email is not registered', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(authService.isEmailRegistered('none@example.com')).resolves.toBe(false);
    });
  });

  describe('hash/compare password', () => {
    it('hashes and compares correctly', async () => {
      const hash = await authService.hashPassword(testPassword);
      expect(hash).toBeDefined();
      await expect(authService.comparePassword(testPassword, hash)).resolves.toBe(true);
      await expect(authService.comparePassword('wrong', hash)).resolves.toBe(false);
    });
  });

  describe('verifyEmailToken', () => {
    it('succeeds for verified, not expired, matching token', async () => {
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue({
        email: testEmail,
        isVerified: true,
        verificationCode: '123456',
        codeExpiresAt: new Date(Date.now() + 60_000),
      });
      await expect(authService.verifyEmailToken(testEmail, '123456')).resolves.toBeDefined();
    });

    it('throws for not verified', async () => {
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue({
        email: testEmail,
        isVerified: false,
        verificationCode: '123456',
        codeExpiresAt: new Date(Date.now() + 60_000),
      });
      await expect(authService.verifyEmailToken(testEmail, '123456')).rejects.toThrow('not been verified');
    });

    it('throws for invalid token', async () => {
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue({
        email: testEmail,
        isVerified: true,
        verificationCode: '654321',
        codeExpiresAt: new Date(Date.now() + 60_000),
      });
      await expect(authService.verifyEmailToken(testEmail, '123456')).rejects.toThrow('Invalid verification code');
    });

    it('throws for expired code', async () => {
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue({
        email: testEmail,
        isVerified: true,
        verificationCode: '123456',
        codeExpiresAt: new Date(Date.now() - 60_000),
      });
      await expect(authService.verifyEmailToken(testEmail, '123456')).rejects.toThrow('expired');
    });
  });

  describe('createUser', () => {
    it('creates user, registration, and registrationData; deletes pending registration if exists', async () => {
      mockPrisma.user.create.mockResolvedValue({ id: 10, email: testEmail, role: 'guest' });
      mockPrisma.registration.create.mockResolvedValue({ id: 20, userId: 10, status: 'pending' });
      mockPrisma.registrationData.create.mockResolvedValue({ id: 30, registrationId: 20, fullName: 'Test User' });
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue({ email: testEmail });

      const result = await authService.createUser({
        email: testEmail,
        hashedPassword: 'hashed',
        fullName: 'Test User',
      });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockPrisma.user.create).toHaveBeenCalled();
      expect(mockPrisma.registration.create).toHaveBeenCalled();
      expect(mockPrisma.registrationData.create).toHaveBeenCalled();
      expect(mockPrisma.pendingRegistration.delete).toHaveBeenCalledWith({ where: { email: testEmail } });

      expect(result.user.email).toBe(testEmail);
      expect(result.registration.status).toBe('pending');
      expect(result.registrationData.fullName).toBe('Test User');
    });

    it('skips delete if pending registration does not exist', async () => {
      mockPrisma.user.create.mockResolvedValue({ id: 10, email: testEmail, role: 'guest' });
      mockPrisma.registration.create.mockResolvedValue({ id: 20, userId: 10, status: 'pending' });
      mockPrisma.registrationData.create.mockResolvedValue({ id: 30, registrationId: 20, fullName: 'Minimal User' });
      mockPrisma.pendingRegistration.findUnique.mockResolvedValue(null);

      const result = await authService.createUser({
        email: testEmail,
        hashedPassword: 'hashed',
        fullName: 'Minimal User',
      });

      expect(mockPrisma.pendingRegistration.delete).not.toHaveBeenCalled();
      expect(result.registrationData.fullName).toBe('Minimal User');
    });
  });

  describe('authenticateUser', () => {
    it('authenticates when email/password valid and active', async () => {
      const hash = await authService.hashPassword(testPassword);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1, email: testEmail, password: hash, role: 'guest', recordStatus: 'active',
      });
      const user = await authService.authenticateUser(testEmail, testPassword);
      expect(user.email).toBe(testEmail);
      expect(user.role).toBe('guest');
      expect(user.password).toBeUndefined();
    });

    it('throws when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      await expect(authService.authenticateUser('none@example.com', testPassword)).rejects.toThrow('Invalid email or password');
    });

    it('throws when inactive', async () => {
      const hash = await authService.hashPassword(testPassword);
      mockPrisma.user.findUnique.mockResolvedValue({ id: 1, email: testEmail, password: hash, recordStatus: 'inactive' });
      await expect(authService.authenticateUser(testEmail, testPassword)).rejects.toThrow('Account is not active');
    });
  });
});
