import express, { Request, Response, Router } from 'express';
declare const router: Router;
declare const getPersonalData: (req: Request, res: Response, next: express.NextFunction) => void;
declare const updatePersonalData: (req: Request, res: Response, next: express.NextFunction) => void;
declare const lockPersonalData: (req: Request, res: Response, next: express.NextFunction) => void;
declare const generatePdf: (req: Request, res: Response, next: express.NextFunction) => void;
declare const getPersonalDataLockStatus: (req: Request, res: Response, next: express.NextFunction) => void;
export { getPersonalData, updatePersonalData, lockPersonalData, generatePdf, getPersonalDataLockStatus, };
export default router;
//# sourceMappingURL=personalDataController.d.ts.map