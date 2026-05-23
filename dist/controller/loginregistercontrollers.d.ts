import { Request, Response, Router } from 'express';
declare const router: Router;
declare const login: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const register: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const requestVerification: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const verifyEmail: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const requestStudentVerification: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const verifyStudent: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const upgradeToStudent: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const forgotPassword: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const resetPassword: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export { register as registerUser, login as loginUser, verifyEmail as verifyCode, requestVerification, requestStudentVerification, verifyStudent, upgradeToStudent, forgotPassword, resetPassword, };
export default router;
//# sourceMappingURL=loginregistercontrollers.d.ts.map