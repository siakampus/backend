import { Request, Response, Router } from 'express';
declare const router: Router;
declare const getRegistrationSections: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getRegistrationSectionById: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getFormattedRegistrationData: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const saveRegistrationSubsection: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const saveRegistrationSubsectionById: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const saveRegistrationSection: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getStudentRegistrationData: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export { getRegistrationSections, getRegistrationSectionById, getFormattedRegistrationData, saveRegistrationSubsection, saveRegistrationSubsectionById, saveRegistrationSection, getStudentRegistrationData, };
export default router;
//# sourceMappingURL=registrationController.d.ts.map