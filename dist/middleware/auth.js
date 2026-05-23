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
export async function authenticateJWT(req, res, next) {
    let session = null;
    try {
        session = await auth.api.getSession({
            headers: fromNodeHeaders(req.headers),
        });
    }
    catch {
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
    req.user = businessUser;
    req.session = session;
    next();
}
// ---------------------------------------------------------------
// Role-based route guards
// ---------------------------------------------------------------
export function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ error: 'Authentication required' });
            return;
        }
        const userRole = req.user.role;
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
