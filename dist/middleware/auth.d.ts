import { Request, Response, NextFunction } from 'express';
export declare function register({ email, password, role, verificationCode, userData, }: {
    email: string;
    password: string;
    role?: string;
    verificationCode?: string;
    userData?: any;
}): Promise<any>;
export declare function login({ email, password, }: {
    email: string;
    password: string;
}): Promise<any>;
export declare function authenticateJWT(req: Request, res: Response, next: NextFunction): Promise<any>;
export declare function requireRole(...allowedRoles: string[]): (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireStudent: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireLecturer: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireStudentOrLecturer: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireGuest: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireCalonMahasiswa: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireStudentOrCalonMahasiswa: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const requireAdmin: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare function requestEmailVerification({ email, }: {
    email: string;
}): Promise<any>;
export declare function verifyEmailCode({ email, code, }: {
    email: string;
    code: string;
}): Promise<any>;
//# sourceMappingURL=auth.d.ts.map