import { Request, Response, NextFunction } from 'express';

export const validatePagination = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { skip = '0', take = '10' } = req.query;

  const skipNum = parseInt(skip as string, 10);
  const takeNum = parseInt(take as string, 10);

  if (isNaN(skipNum) || skipNum < 0) {
    res.status(400).json({
      error: 'Invalid skip parameter',
      message: 'skip must be a non-negative integer',
    });
    return;
  }

  if (isNaN(takeNum) || takeNum < 1 || takeNum > 100) {
    res.status(400).json({
      error: 'Invalid take parameter',
      message: 'take must be between 1 and 100',
    });
    return;
  }

  (req as any).pagination = { skip: skipNum, take: takeNum };
  next();
};

export const validateRegistrationFilters = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const { status, programChoice1Faculty } = req.query;

  (req as any).filters = {};

  if (status) {
    (req as any).filters.status = status;
  }

  if (programChoice1Faculty) {
    (req as any).filters.programChoice1Faculty = programChoice1Faculty;
  }

  next();
};
