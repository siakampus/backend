import express from 'express';
import registrationService from '../services/registrationService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import { validatePagination, validateRegistrationFilters } from '../middleware/validation.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registrations:
 *   get:
 *     summary: Get list of student registrations (Admin only)
 *     description: Retrieve paginated list of student registrations with optional filtering. Admin authentication required.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: skip
 *         schema:
 *           type: integer
 *           default: 0
 *           minimum: 0
 *         description: Number of records to skip (for pagination)
 *       - in: query
 *         name: take
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *         description: Number of records to return (max 100)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by registration status (e.g., pending, approved, rejected)
 *       - in: query
 *         name: programChoice1Faculty
 *         schema:
 *           type: string
 *         description: Filter by first choice faculty (e.g., Engineering, Medicine)
 *     responses:
 *       200:
 *         description: Successfully retrieved registrations list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       fullName:
 *                         type: string
 *                         example: "John Doe"
 *                       nik:
 *                         type: string
 *                         example: "1234567890123456"
 *                       dateOfBirth:
 *                         type: string
 *                         format: date-time
 *                         example: "2000-01-15T00:00:00.000Z"
 *                       gender:
 *                         type: string
 *                         example: "male"
 *                       programChoice1Faculty:
 *                         type: string
 *                         example: "Engineering"
 *                       programChoice1Major:
 *                         type: string
 *                         example: "Computer Science"
 *                       feedback:
 *                         type: string
 *                         nullable: true
 *                         example: null
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                         example: "2025-10-15T10:30:00.000Z"
 *                       status:
 *                         type: string
 *                         example: "pending"
 *                       isLocked:
 *                         type: boolean
 *                         example: false
 *                       isPersonalDataLocked:
 *                         type: boolean
 *                         example: false
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     skip:
 *                       type: integer
 *                       example: 0
 *                     take:
 *                       type: integer
 *                       example: 10
 *                     total:
 *                       type: integer
 *                       example: 150
 *                     hasMore:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Bad request - Invalid parameters
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid skip parameter"
 *                 message:
 *                   type: string
 *                   example: "skip must be a non-negative integer"
 *       401:
 *         description: Unauthorized - No token provided or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "No token provided"
 *       403:
 *         description: Forbidden - Admin access required
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Admin access required"
 *                 message:
 *                   type: string
 *                   example: "Admin access required"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal server error"
 *                 message:
 *                   type: string
 */
const getStudentRegistrations = asyncHandler(async (req, res) => {
  const { skip, take } = req.pagination;
  const filters = req.filters;

  const result = await registrationService.getStudentRegistrations({
    skip,
    take,
    filters,
  });

  res.status(200).json(result);
});

router.get(
  '/registrations',
  authenticateJWT,
  requireAdmin,
  validatePagination,
  validateRegistrationFilters,
  getStudentRegistrations
);

export default router;
export { getStudentRegistrations };
