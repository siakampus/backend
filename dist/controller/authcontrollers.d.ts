import express, { Request, Response, Router } from 'express';
declare const router: Router;
declare const getProfile: (req: Request, res: Response, next: express.NextFunction) => void;
declare const studentOnlyRoute: (req: Request, res: Response, next: express.NextFunction) => void;
declare const lecturerOnlyRoute: (req: Request, res: Response, next: express.NextFunction) => void;
declare const studentOrLecturerRoute: (req: Request, res: Response, next: express.NextFunction) => void;
declare const refreshTokenRoute: (req: Request, res: Response, next: express.NextFunction) => void;
export { getProfile, studentOnlyRoute, lecturerOnlyRoute, studentOrLecturerRoute, refreshTokenRoute as refreshToken, };
export default router;
//# sourceMappingURL=authcontrollers.d.ts.map