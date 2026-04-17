import { Request, Response, Router } from 'express';
declare const router: Router;
declare const getProfile: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const studentOnlyRoute: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const lecturerOnlyRoute: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const studentOrLecturerRoute: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const refreshTokenRoute: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export { getProfile, studentOnlyRoute, lecturerOnlyRoute, studentOrLecturerRoute, refreshTokenRoute as refreshToken, };
export default router;
//# sourceMappingURL=authcontrollers.d.ts.map