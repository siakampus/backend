import { Request, Response, Router } from 'express';
declare const router: Router;
declare const requestVerification: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const verifyCode: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const requestStudentVerification: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const verifyStudent: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const upgradeToStudent: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const forgotPassword: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const resetPassword: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const saveRegistrationData: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export { requestVerification, verifyCode, requestStudentVerification, verifyStudent, upgradeToStudent, forgotPassword, resetPassword, saveRegistrationData, };
export default router;
//# sourceMappingURL=loginregistercontrollers.d.ts.map