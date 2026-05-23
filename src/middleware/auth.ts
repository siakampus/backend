/**
 * Auth middleware for SIA Kampus.
 *
 * Authentication is fully delegated to BetterAuth (src/lib/auth.ts).
 * This file contains only:
 *  1. authenticateJWT  — verifies BetterAuth session / JWT, bridges to
 *                        the business `users` table (integer ID)
 *  2. requireRole / role-specific guards — protects routes by role
 *
 * No custom JWT signing, bcrypt, or OTP logic lives here any more.
 * Those responsibilities belong to BetterAuth or authService.ts.
 */
import { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../lib/auth.js';
import prisma from '../utils/prisma.js';

// ---------------------------------------------------------------
// authenticateJWT
// ---------------------------------------------------------------
// Reads the BetterAuth session from:
//   • Authorization: Bearer <session-token>  (via bearer plugin)
//   • Authorization: Bearer <jwt>            (via jwt plugin)
//   • Cookie (if using cookie-based sessions)
//
// After BetterAuth verifies the token, bridges to the business
// `users` table via email so every controller gets:
//   req.user.id       — Int  (business user ID)
//   req.user.email    — string
//   req.user.role     — string
//   req.user.recordStatus — string
// ---------------------------------------------------------------
export async function authenticateJWT(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  let session: Awaited<ReturnType<typeof auth.api.getSession>> | null = null;

  try {
    session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
  } catch {
    // getSession throws on malformed token — treat as unauthenticated
  }

  if (!session?.user) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  // Bridge: BetterAuth user (string id) → business user (integer id)
  const businessUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      email: true,
      role: true,
      recordStatus: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!businessUser) {
    res.status(401).json({ error: 'User not found' });
    return;
  }

  if (businessUser.recordStatus !== 'active') {
    res.status(401).json({ error: 'Account is not active' });
    return;
  }

  (req as any).user = businessUser;
  (req as any).session = session;

  next();
}

// ---------------------------------------------------------------
// Role-based route guards
// ---------------------------------------------------------------
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!(req as any).user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const userRole = (req as any).user.role;

    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: userRole,
      });
      return;
    }

    next();
  };
}

export const requireStudent = requireRole('student', 'calon_mahasiswa');
export const requireLecturer = requireRole('lecturer');
export const requireStudentOrLecturer = requireRole('student', 'lecturer', 'calon_mahasiswa');
export const requireGuest = requireRole('guest');
export const requireCalonMahasiswa = requireRole('calon_mahasiswa');
export const requireStudentOrCalonMahasiswa = requireRole('student', 'calon_mahasiswa');
export const requireAdmin = requireRole('admin');
export const requireAssistantLecturer = requireRole('assistant_lecturer');
export const requireLecturerOrAssistant = requireRole('lecturer', 'assistant_lecturer');
