import { Request, Response, NextFunction } from 'express';
export declare const uploadSingle: (fieldName: string) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const uploadMultiple: (fieldName: string, maxCount?: number) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteFile: (fileId: string) => Promise<boolean>;
export declare const uploadProfilePicture: (req: Request, res: Response, next: NextFunction) => Promise<any>;
export declare const getFileUrl: (fileId: string) => string;
//# sourceMappingURL=fileUpload.d.ts.map