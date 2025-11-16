import express from 'express';
import adminRegistrationConfigService from '../services/adminRegistrationConfigService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registration/config:
 *   get:
 *     summary: Get full registration form configuration
 *     description: Retrieve complete nested structure of sections, subsections, and fields with visibility status
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Configuration retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 *       500:
 *         description: Internal server error
 */
router.get(
  '/config',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const config = await adminRegistrationConfigService.getFullConfig();
    res.status(200).json(config);
  })
);

/**
 * @swagger
 * /admin/registration/visibility:
 *   patch:
 *     summary: Update visibility for sections, subsections, and fields
 *     description: Batch update visibility with optional cascading behavior
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               sections:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - id
 *                     - isVisible
 *                   properties:
 *                     id:
 *                       type: integer
 *                     isVisible:
 *                       type: boolean
 *               subsections:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - id
 *                     - isVisible
 *                   properties:
 *                     id:
 *                       type: integer
 *                     isVisible:
 *                       type: boolean
 *               fields:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - id
 *                     - isVisible
 *                   properties:
 *                     id:
 *                       type: integer
 *                     isVisible:
 *                       type: boolean
 *               cascade:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       200:
 *         description: Visibility updated successfully
 *       400:
 *         description: Bad request - Invalid IDs or empty payload
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 *       500:
 *         description: Internal server error
 */
router.patch(
  '/visibility',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    try {
      await adminRegistrationConfigService.multiUpdateVisibility(req.body);
      res.status(200).json({
        success: true,
        message: 'Visibility updated successfully',
      });
    } catch (error) {
      if (error.message.includes('not found') || error.message.includes('No updates')) {
        return res.status(400).json({ error: error.message });
      }
      throw error;
    }
  })
);

export default router;


/**
 * @swagger
 * /admin/registration/fields/required:
 *   patch:
 *     summary: Bulk update field required status
 *     description: Update isRequired status for multiple fields in a single request
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               type: object
 *               required:
 *                 - id
 *                 - isRequired
 *               properties:
 *                 id:
 *                   type: integer
 *                 isRequired:
 *                   type: boolean
 *           example:
 *             - id: 1
 *               isRequired: true
 *             - id: 2
 *               isRequired: false
 *     responses:
 *       200:
 *         description: Fields updated successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: One or more field IDs not found
 */
router.patch(
  '/fields/required',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const fields = req.body;

    if (!Array.isArray(fields) || fields.length === 0) {
      return res.status(400).json({ error: 'Request body must be a non-empty array' });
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
      res.status(200).json({
        success: true,
        message: 'Fields updated successfully',
        updatedCount: fields.length,
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({ error: error.message });
      }
      throw error;
    }
  })
);
