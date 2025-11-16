import express from 'express';
import adminRegistrationResultService from '../services/adminRegistrationResultService.js';
import adminRegistrationResultMapper from '../dto/adminRegistrationResultMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registration/{id}/result:
 *   patch:
 *     summary: Update registration result (Admin only)
 *     description: Set the acceptance/rejection result for a specific student registration. Only locked and validated registrations can be updated.
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Registration ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isAccepted
 *             properties:
 *               isAccepted:
 *                 type: boolean
 *                 description: true for ACCEPTED, false for REJECTED
 *                 example: true
 *     responses:
 *       200:
 *         description: Registration result updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Registration result updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     status:
 *                       type: string
 *                       example: ACCEPTED
 *       400:
 *         description: Bad request - Registration not locked or not validated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Registration must be locked before setting result
 *       403:
 *         description: Forbidden - Admin access required
 *       404:
 *         description: Registration not found
 */
router.patch(
  '/:id/result',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const registrationId = parseInt(req.params.id);
    const { isAccepted } = req.body;

    if (typeof isAccepted !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAccepted must be a boolean value',
      });
    }

    const updatedRegistration = await adminRegistrationResultService.updateRegistrationResult(
      registrationId,
      isAccepted,
      req.user
    );

    const responseData = adminRegistrationResultMapper.toResultDTO(updatedRegistration);

    res.status(200).json({
      success: true,
      message: 'Registration result updated successfully',
      data: responseData,
    });
  })
);

export default router;

