import express from 'express';
import validationService from '../services/validationService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registrations/validate:
 *   post:
 *     summary: Validate student registrations (Admin only)
 *     description: Validate one or multiple student registrations. Only locked registrations can be validated.
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ids
 *             properties:
 *               ids:
 *                 oneOf:
 *                   - type: integer
 *                     description: Single registration ID
 *                     example: 1
 *                   - type: array
 *                     description: Array of registration IDs
 *                     items:
 *                       type: integer
 *                     example: [1, 2, 3]
 *           examples:
 *             singleId:
 *               summary: Validate single registration
 *               value:
 *                 ids: 1
 *             multipleIds:
 *               summary: Validate multiple registrations
 *               value:
 *                 ids: [1, 2, 3]
 *     responses:
 *       200:
 *         description: Validation results
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   description: Overall success status
 *                 message:
 *                   type: string
 *                   description: Result message
 *                 validated:
 *                   type: array
 *                   description: Successfully validated registrations
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       status:
 *                         type: string
 *                 failed:
 *                   type: array
 *                   description: Failed validations with reasons
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       reason:
 *                         type: string
 *             examples:
 *               allSuccess:
 *                 summary: All validations successful
 *                 value:
 *                   success: true
 *                   message: Successfully validated 2 registration(s)
 *                   validated:
 *                     - id: 1
 *                       status: validated
 *                     - id: 2
 *                       status: validated
 *               partialSuccess:
 *                 summary: Partial success
 *                 value:
 *                   success: true
 *                   message: Successfully validated 1 registration(s)
 *                   validated:
 *                     - id: 1
 *                       status: validated
 *                   failed:
 *                     - id: 2
 *                       reason: Registration is not locked
 *                     - id: 3
 *                       reason: Registration already validated
 *       400:
 *         description: Bad request (missing or invalid IDs)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: No registration IDs provided
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (not admin)
 *       404:
 *         description: No registrations found
 */
router.post(
  '/validate',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { ids } = req.body;

    if (!ids) {
      return res.status(400).json({
        error: 'Missing required field: ids',
      });
    }

    const result = await validationService.validateRegistrations(ids);

    res.json(result);
  })
);

export default router;

