import express, { Request, Response, Router } from 'express';
import adminRegistrationResultService from '../services/adminRegistrationResultService.js';
import adminRegistrationResultMapper from '../dto/adminRegistrationResultMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router: Router = express.Router();

router.patch(
  '/:id/result',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req: any, res: Response) => {
    const registrationId = parseInt(req.params.id);
    const { isAccepted } = req.body;

    if (typeof isAccepted !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAccepted must be a boolean value',
      });
    }

    const updatedRegistration =
      await adminRegistrationResultService.updateRegistrationResult(
        registrationId,
        isAccepted,
        req.user,
      );

    const responseData =
      adminRegistrationResultMapper.toResultDTO(updatedRegistration);

    return res.status(200).json({
      success: true,
      message: 'Registration result updated successfully',
      data: responseData,
    });
  }),
);

export default router;
