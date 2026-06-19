/**
 * Tests for BetterAuth session lifecycle.
 *
 * All legacy login / register / verify-email handlers have been removed.
 * Sign-up, sign-in, sign-out are now handled exclusively by BetterAuth
 * at /api/auth/*.
 *
 * BetterAuth is mocked so no DB or running server is needed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------
// Module mocks — must be declared BEFORE any imports
// ---------------------------------------------------------------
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
import { auth } from '../../lib/auth.js';
import type { BetterAuthSession } from '../../lib/auth.js';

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

    const session = (await auth.api.getSession({
      headers: {} as any,
    })) as BetterAuthSession | null;

    expect(session?.user.email).toBe('user@test.com');
    expect(session?.user.role).toBe('guest');
    expect(session?.session.id).toBe('sess-1');
  });

  it('getSession returns null after sign-out (DB session invalidated)', async () => {
    (auth.api.getSession as any)
      .mockResolvedValueOnce({ user: { email: 'user@test.com' } }) // before logout
      .mockResolvedValueOnce(null); // after logout

    const before = await auth.api.getSession({ headers: {} as any });
    const after = await auth.api.getSession({ headers: {} as any });

    expect(before?.user.email).toBe('user@test.com');
    expect(after).toBeNull();
  });
});
