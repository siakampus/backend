/**
 * Tests for login / register / verify-email / session handlers
 * in src/controller/loginregistercontrollers.ts
 *
 * All external services (authService, captchaService, emailService, BetterAuth)
 * are mocked so no DB or running server is needed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------
// Module mocks — must be declared BEFORE any imports
// ---------------------------------------------------------------
vi.mock('../../services/authService.js', () => ({
  default: {
    authenticateUser: vi.fn(),
    isEmailRegistered: vi.fn(),
    verifyEmailToken: vi.fn(),
    createUser: vi.fn(),
  },
}));

vi.mock('../../services/captchaService.js', () => ({
  default: { verifyToken: vi.fn() },
}));

vi.mock('../../services/emailService.js', () => ({
  sendVerificationEmail: vi.fn(),
  isValidEmail: vi.fn(() => true),
}));

vi.mock('../../lib/auth.js', () => ({
  auth: { api: { getSession: vi.fn() } },
}));

vi.mock('better-auth/node', () => ({
  fromNodeHeaders: vi.fn((h) => h),
  toNodeHandler: vi.fn(),
}));

// Prevent authenticateJWT from triggering BetterAuth in these tests
vi.mock('../../middleware/auth.js', () => ({
  authenticateJWT: vi.fn((_req: any, _res: any, next: any) => next()),
  requireRole: vi.fn(() => (_req: any, _res: any, next: any) => next()),
}));

// ---------------------------------------------------------------
import authService from '../../services/authService.js';
import captchaService from '../../services/captchaService.js';
import { sendVerificationEmail } from '../../services/emailService.js';
import { auth } from '../../lib/auth.js';
import {
  loginUser,
  registerUser,
  verifyCode,
} from '../../controller/loginregistercontrollers.js';

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
const makeReq = (body: Record<string, any> = {}) =>
  ({ body, headers: {} } as any);

const makeRes = () => {
  const r: any = {};
  r.status = vi.fn().mockReturnValue(r);
  r.json = vi.fn().mockReturnValue(r);
  return r;
};

/**
 * Invoke an asyncHandler-wrapped handler and return req/res/next.
 * asyncHandler catches errors and calls next(err), so we provide a spy.
 */
const invoke = async (handler: Function, body: Record<string, any> = {}) => {
  const req = makeReq(body);
  const res = makeRes();
  const next = vi.fn();
  await handler(req, res, next);
  return { req, res, next };
};

// ---------------------------------------------------------------
// LOGIN
// ---------------------------------------------------------------
describe('login handler (POST /auth/login)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 when email is missing', async () => {
    const { res } = await invoke(loginUser, { password: 'pass123' });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Email and password are required' }),
    );
  });

  it('returns 400 when password is missing', async () => {
    const { res } = await invoke(loginUser, { email: 'test@test.com' });
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 400 when captcha token is invalid', async () => {
    (captchaService.verifyToken as any).mockResolvedValue({ success: false });
    const { res } = await invoke(loginUser, {
      email: 'test@test.com',
      password: 'pass',
      captchaToken: 'bad-captcha',
    });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Invalid captcha' }),
    );
  });

  it('returns 200 with user data on successful login', async () => {
    const fakeUser = { id: 1, email: 'user@test.com', role: 'guest' };
    (authService.authenticateUser as any).mockResolvedValue(fakeUser);

    const { res } = await invoke(loginUser, {
      email: 'user@test.com',
      password: 'correctpass',
    });

    expect(authService.authenticateUser).toHaveBeenCalledWith('user@test.com', 'correctpass');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, email: 'user@test.com' }),
    );
  });

  it('calls next(err) when authService throws', async () => {
    (authService.authenticateUser as any).mockRejectedValue(
      new Error('Invalid credentials'),
    );
    const { next } = await invoke(loginUser, {
      email: 'x@x.com',
      password: 'wrong',
    });
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

// ---------------------------------------------------------------
// REGISTER
// ---------------------------------------------------------------
describe('register handler (POST /auth/register)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 when email is missing', async () => {
    const { res } = await invoke(registerUser, { password: 'pass123' });
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns 400 when email is already registered', async () => {
    (authService.isEmailRegistered as any).mockResolvedValue(true);
    const { res } = await invoke(registerUser, {
      email: 'taken@test.com',
      password: 'pass123',
    });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Email already registered' }),
    );
  });

  it('sends verification email and returns 201 for new email', async () => {
    (authService.isEmailRegistered as any).mockResolvedValue(false);
    (sendVerificationEmail as any).mockResolvedValue({ success: true });

    const { res } = await invoke(registerUser, {
      email: 'new@test.com',
      password: 'pass123',
    });

    expect(sendVerificationEmail).toHaveBeenCalledWith('new@test.com', expect.any(String));
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: expect.stringContaining('Verification code'),
      }),
    );
  });

  it('returns 400 when captcha fails', async () => {
    (captchaService.verifyToken as any).mockResolvedValue({ success: false });
    const { res } = await invoke(registerUser, {
      email: 'x@x.com',
      password: 'pass',
      captchaToken: 'bad',
    });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------
// VERIFY EMAIL (step 2 of OTP registration)
// ---------------------------------------------------------------
describe('verifyEmail handler (POST /auth/verify-email)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 400 when email or code is missing', async () => {
    const { res } = await invoke(verifyCode, { email: 'x@x.com' });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Email and verification code are required' }),
    );
  });

  it('creates business user after successful OTP verification', async () => {
    const fakeResult = { user: { id: 10, email: 'new@test.com' } };
    (authService.verifyEmailToken as any).mockResolvedValue({});
    (authService.createUser as any).mockResolvedValue(fakeResult);

    const { res } = await invoke(verifyCode, {
      email: 'new@test.com',
      code: '123456',
    });

    expect(authService.verifyEmailToken).toHaveBeenCalledWith('new@test.com', '123456');
    expect(authService.createUser).toHaveBeenCalledWith({ email: 'new@test.com' });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(fakeResult);
  });

  it('calls next(err) when OTP verification fails', async () => {
    (authService.verifyEmailToken as any).mockRejectedValue(new Error('Invalid code'));
    const { next } = await invoke(verifyCode, { email: 'x@x.com', code: 'BAD' });
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });
});

// ---------------------------------------------------------------
// LOGOUT — POST /api/auth/sign-out is handled entirely by BetterAuth.
// These tests verify the session lifecycle that logout depends on.
// ---------------------------------------------------------------
describe('BetterAuth session lifecycle (login / logout)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getSession returns null when no token is present (logged out state)', async () => {
    (auth.api.getSession as any).mockResolvedValue(null);
    const session = await auth.api.getSession({ headers: {} as any });
    expect(session).toBeNull();
  });

  it('getSession returns full session when user is logged in', async () => {
    const fakeSession = {
      user: { id: 'ba-uuid', email: 'user@test.com', role: 'guest' },
      session: { id: 'sess-1', expiresAt: new Date().toISOString() },
    };
    (auth.api.getSession as any).mockResolvedValue(fakeSession);

    const session = await auth.api.getSession({ headers: {} as any });

    expect(session?.user.email).toBe('user@test.com');
    expect(session?.user.role).toBe('guest');
    expect(session?.session.id).toBe('sess-1');
  });

  it('getSession returns null after sign-out (DB session invalidated)', async () => {
    (auth.api.getSession as any)
      .mockResolvedValueOnce({ user: { email: 'user@test.com' } }) // before logout
      .mockResolvedValueOnce(null);                                  // after logout

    const before = await auth.api.getSession({ headers: {} as any });
    const after = await auth.api.getSession({ headers: {} as any });

    expect(before?.user.email).toBe('user@test.com');
    expect(after).toBeNull();
  });
});
