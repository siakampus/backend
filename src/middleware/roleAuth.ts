import { Response, NextFunction, Request } from 'express';
import { AppError } from './errorHandler.js';

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!(req as any).user) {
    throw new AppError('Authentication required', 401);
  }

  if ((req as any).user.role !== 'admin') {
    throw new AppError('Admin access required', 403);
  }

  next();
};
