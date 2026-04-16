import express, { Request, Response, Router } from 'express';
import adminLockService from '../services/adminLockService.js';
import adminUnlockService from '../services/adminUnlockService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router: Router = express.Router();

router.post(
  '/lock',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const { ids } = req.body;

    const result = await adminLockService.lockRegistrations(ids, req.user);

    res.status(200).json(result);
  }),
);

router.put(
  '/:userId/unlock-registration',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const userId = Number.parseInt(req.params.userId, 10);

    if (Number.isNaN(userId) || userId <= 0) {
      const error = new Error('Invalid user ID');
      (error as any).statusCode = 400;
      throw error;
    }

    const result = await adminUnlockService.unlockRegistration(userId);

    res.status(200).json(result);
  }),
);

router.put(
  '/:userId/unlock-personal-data',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const userId = Number.parseInt(req.params.userId, 10);

    if (Number.isNaN(userId) || userId <= 0) {
      const error = new Error('Invalid user ID');
      (error as any).statusCode = 400;
      throw error;
    }

    const result = await adminUnlockService.unlockPersonalData(userId);

    res.status(200).json(result);
  }),
);

export default router;
