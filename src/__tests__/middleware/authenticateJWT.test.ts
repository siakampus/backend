/**
 * Tests for src/middleware/auth.ts — authenticateJWT + role guards
 *
 * BetterAuth (auth.api.getSession) and Prisma are fully mocked so no
 * database or running auth server is needed.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authenticateJWT, requireRole, requireAdmin, requireStudent } from '../../middleware/auth.js';

// ---------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------
vi.mock('../../lib/auth.js', () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock('better-auth/node', () => ({
  fromNodeHeaders: vi.fn((headers) => headers),
}));

vi.mock('../../utils/prisma.js', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { auth } from '../../lib/auth.js';
import prisma from '../../utils/prisma.js';

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------
const mockReq = (headers: Record<string, string> = {}) =>
  ({ headers, user: undefined, session: undefined } as any);

const mockRes = () => {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

const mockNext = () => vi.fn();

// ---------------------------------------------------------------
describe('authenticateJWT', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when no session / no bearer token', async () => {
    (auth.api.getSession as any).mockResolvedValue(null);

    const req = mockReq();
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access token required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when getSession throws (malformed token)', async () => {
    (auth.api.getSession as any).mockRejectedValue(new Error('Invalid JWT'));

    const req = mockReq({ authorization: 'Bearer bad-token' });
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Access token required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when business user not found in DB', async () => {
    (auth.api.getSession as any).mockResolvedValue({
      user: { email: 'ghost@example.com' },
      session: {},
    });
    (prisma.user.findUnique as any).mockResolvedValue(null);

    const req = mockReq({ authorization: 'Bearer valid-token' });
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'User not found' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when business user is inactive', async () => {
    (auth.api.getSession as any).mockResolvedValue({
      user: { email: 'inactive@example.com' },
      session: {},
    });
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 5,
      email: 'inactive@example.com',
      role: 'guest',
      recordStatus: 'inactive',
    });

    const req = mockReq({ authorization: 'Bearer valid-token' });
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Account is not active' });
    expect(next).not.toHaveBeenCalled();
  });

  it('populates req.user and calls next() for a valid session', async () => {
    const fakeSession = { user: { email: 'user@example.com' }, session: { id: 'sess-1' } };
    const fakeBusinessUser = {
      id: 42,
      email: 'user@example.com',
      role: 'guest',
      recordStatus: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    (auth.api.getSession as any).mockResolvedValue(fakeSession);
    (prisma.user.findUnique as any).mockResolvedValue(fakeBusinessUser);

    const req = mockReq({ authorization: 'Bearer valid-token' });
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    expect(req.user).toEqual(fakeBusinessUser);
    expect(req.session).toEqual(fakeSession);
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('bridges correctly: BetterAuth email is used to look up integer user ID', async () => {
    (auth.api.getSession as any).mockResolvedValue({
      user: { id: 'str-uuid-123', email: 'bridge@example.com' },
      session: {},
    });
    (prisma.user.findUnique as any).mockResolvedValue({
      id: 7,
      email: 'bridge@example.com',
      role: 'admin',
      recordStatus: 'active',
    });

    const req = mockReq({ authorization: 'Bearer token' });
    const res = mockRes();
    const next = mockNext();

    await authenticateJWT(req, res, next);

    // The integer Id (7) should be what controllers receive
    expect(req.user.id).toBe(7);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'bridge@example.com' },
      select: expect.any(Object),
    });
  });
});

// ---------------------------------------------------------------
describe('requireRole', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 401 when no req.user set', () => {
    const middleware = requireRole('admin');
    const req = { user: undefined } as any;
    const res = mockRes();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 when user role does not match', () => {
    const middleware = requireRole('admin');
    const req = { user: { role: 'guest' } } as any;
    const res = mockRes();
    const next = mockNext();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Insufficient permissions', current: 'guest' }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('calls next() when user has an allowed role', () => {
    const middleware = requireRole('admin', 'student');
    const req = { user: { role: 'admin' } } as any;
    const res = mockRes();
    const next = mockNext();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------
describe('requireAdmin shorthand', () => {
  it('blocks non-admin roles', () => {
    const req = { user: { role: 'guest' } } as any;
    const res = mockRes();
    const next = mockNext();

    requireAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('allows admin role', () => {
    const req = { user: { role: 'admin' } } as any;
    const res = mockRes();
    const next = mockNext();

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });
});

// ---------------------------------------------------------------
describe('requireStudent shorthand', () => {
  it('allows student role', () => {
    const req = { user: { role: 'student' } } as any;
    const res = mockRes();
    const next = mockNext();

    requireStudent(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('allows calon_mahasiswa role', () => {
    const req = { user: { role: 'calon_mahasiswa' } } as any;
    const res = mockRes();
    const next = mockNext();

    requireStudent(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('blocks lecturer role', () => {
    const req = { user: { role: 'lecturer' } } as any;
    const res = mockRes();
    const next = mockNext();

    requireStudent(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
  });
});
