import { Request, Response, Router } from 'express';
declare const router: Router;
declare const getUserProfile: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const updatePhoneNumber: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const uploadProfilePicture: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getProfilePicture: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const deleteProfilePicture: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export { getUserProfile, updatePhoneNumber, uploadProfilePicture, getProfilePicture, deleteProfilePicture, };
export default router;
//# sourceMappingURL=userController.d.ts.map