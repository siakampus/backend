import express, { Request, Response, Router } from 'express';
import adminRegistrationConfigService from '../services/adminRegistrationConfigService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router: Router = express.Router();

router.get(
  '/config',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const config = await adminRegistrationConfigService.getFullConfig();
    return res.status(200).json(config);
  }),
);

router.patch(
  '/visibility',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    try {
      await adminRegistrationConfigService.multiUpdateVisibility(req.body);
      return res.status(200).json({
        success: true,
        message: 'Visibility updated successfully',
      });
    } catch (error: any) {
      if (
        error.message.includes('not found') ||
        error.message.includes('No updates')
      ) {
        return res.status(400).json({ error: error.message });
      }
      throw error;
    }
  }),
);

router.patch(
  '/fields/required',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const fields = req.body;

    if (!Array.isArray(fields) || fields.length === 0) {
      return res
        .status(400)
        .json({ error: 'Request body must be a non-empty array' });
    }

    for (const field of fields) {
      if (!field.id || typeof field.isRequired !== 'boolean') {
        return res.status(400).json({
          error: 'Each field must have id (number) and isRequired (boolean)',
        });
      }
    }

    try {
      await adminRegistrationConfigService.bulkUpdateFieldRequired(fields);
      return res.status(200).json({
        success: true,
        message: 'Fields updated successfully',
        updatedCount: fields.length,
      });
    } catch (error: any) {
      if (error.message.includes('not found')) {
        return res.status(404).json({ error: error.message });
      }
      throw error;
    }
  }),
);

export default router;
