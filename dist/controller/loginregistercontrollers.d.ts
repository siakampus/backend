import express, { Request, Response, Router } from 'express';
declare const router: Router;
declare const login: (req: Request, res: Response, next: express.NextFunction) => void;
declare const register: (req: Request, res: Response, next: express.NextFunction) => void;
declare const verifyEmail: (req: Request, res: Response, next: express.NextFunction) => void;
declare const requestStudentVerification: (req: Request, res: Response, next: express.NextFunction) => void;
declare const verifyStudent: (req: Request, res: Response, next: express.NextFunction) => void;
declare const upgradeToStudent: (req: Request, res: Response, next: express.NextFunction) => void;
export { register as registerUser, login as loginUser, verifyEmail as verifyCode, register as requestVerification, requestStudentVerification, verifyStudent, upgradeToStudent, };
export default router;
//# sourceMappingURL=loginregistercontrollers.d.ts.map