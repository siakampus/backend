import express from 'express';
import adminLockService from '../services/adminLockService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registrations/lock:
 *   post:
 *     summary: Lock registrations (Admin only)
 *     description: Lock one or more registrations to prevent further modifications. This is required before setting validation or results.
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
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: Array of registration IDs to lock
 *                 example: [1, 2, 3]
 *     responses:
 *       200:
 *         description: Registrations locked successfully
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
 *                   example: 3 registration(s) locked successfully
 *                 lockedCount:
 *                   type: integer
 *                   example: 3
 *                 requestedIds:
 *                   type: array
 *                   items:
 *                     type: integer
 *                   example: [1, 2, 3]
 *       400:
 *         description: Bad request - Invalid or missing IDs
 *       403:
 *         description: Forbidden - Admin access required
 *       404:
 *         description: No registrations found
 */
router.post(
  '/lock',
  authenticateJWT,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { ids } = req.body;

    const result = await adminLockService.lockRegistrations(ids, req.user);

    res.status(200).json(result);
  })
);

export default router;

