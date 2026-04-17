import { Request, Response, Router } from 'express';
declare const router: Router;
declare const getStudentRegistrations: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getStudentRegistrationById: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getPersonalDataById: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const validateRegistrations: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const provideFeedback: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getPayments: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const getPaymentById: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
declare const confirmPayment: (req: Request, res: Response, next: import("express-serve-static-core").NextFunction) => void;
export default router;
export { getStudentRegistrations, getStudentRegistrationById, getPersonalDataById, validateRegistrations, provideFeedback, getPayments, getPaymentById, confirmPayment, };
//# sourceMappingURL=adminController.d.ts.map