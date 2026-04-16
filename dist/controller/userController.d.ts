import express, { Request, Response, Router } from 'express';
declare const router: Router;
declare const getUserProfile: (req: Request, res: Response, next: express.NextFunction) => void;
declare const updatePhoneNumber: (req: Request, res: Response, next: express.NextFunction) => void;
declare const uploadProfilePicture: (req: Request, res: Response, next: express.NextFunction) => void;
declare const getProfilePicture: (req: Request, res: Response, next: express.NextFunction) => void;
declare const deleteProfilePicture: (req: Request, res: Response, next: express.NextFunction) => void;
export { getUserProfile, updatePhoneNumber, uploadProfilePicture, getProfilePicture, deleteProfilePicture, };
export default router;
//# sourceMappingURL=userController.d.ts.map