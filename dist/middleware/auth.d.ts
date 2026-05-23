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
export declare function authenticateJWT(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function requireRole(...allowedRoles: string[]): (req: Request, res: Response, next: NextFunction) => void;
export declare const requireStudent: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireLecturer: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireStudentOrLecturer: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireGuest: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireCalonMahasiswa: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireStudentOrCalonMahasiswa: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireAdmin: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireAssistantLecturer: (req: Request, res: Response, next: NextFunction) => void;
export declare const requireLecturerOrAssistant: (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map