import express from 'express';
import registrationService from '../services/registrationService.js';
import adminPersonalDataService from '../services/adminPersonalDataService.js';
import validationService from '../services/validationService.js';
import adminFeedbackService from '../services/adminFeedbackService.js';
import registrationMapper from '../dto/registrationMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import { validatePagination, validateRegistrationFilters } from '../middleware/validation.js';
import adminRegistrationResultController from './adminRegistrationResultController.js';
import adminLockController from './adminLockController.js';
import adminRegistrationConfigController from './AdminRegistrationConfigController.js';

const router = express.Router();

/**
 * @swagger
 * /admin/registrations:
 *   get:
 *     summary: Get list of student registrations (Admin only)
 *     description: Retrieve paginated list of student registrations with optional filtering. Admin authentication required.
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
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

/**
 * @swagger
 * /admin/registrations/{id}:
 *   get:
 *     summary: Get full registration details of a single student (Admin only)
 *     description: Retrieve complete registration information for a specific student by registration ID. Admin authentication required.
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
 *         example: 1
 *     responses:
 *       200:
 *         description: Successfully retrieved registration details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 fullName:
 *                   type: string
 *                   example: "John Doe"
 *                 nik:
 *                   type: string
 *                   example: "1234567890123456"
 *                 birthPlace:
 *                   type: string
 *                   example: "Jakarta"
 *                 dateOfBirth:
 *                   type: string
 *                   format: date-time
 *                   example: "2000-01-15T00:00:00.000Z"
 *                 gender:
 *                   type: string
 *                   example: "male"
 *                 motherName:
 *                   type: string
 *                   example: "Jane Doe"
 *                 nationality:
 *                   type: string
 *                   example: "Indonesian"
 *                 academicTitle:
 *                   type: string
 *                   example: "S.Kom"
 *                 lastDiplomaName:
 *                   type: string
 *                   example: "High School Diploma"
 *                 phoneNumber:
 *                   type: string
 *                   example: "+628123456789"
 *                 whatsappNumber:
 *                   type: string
 *                   example: "+628123456789"
 *                 telegramNumber:
 *                   type: string
 *                   example: "+628123456789"
 *                 telegramUsername:
 *                   type: string
 *                   example: "@johndoe"
 *                 lineNumber:
 *                   type: string
 *                   example: "0812345678"
 *                 lineId:
 *                   type: string
 *                   example: "johndoe123"
 *                 checkDisclaimer:
 *                   type: boolean
 *                   example: true
 *                 addressOrigin:
 *                   type: string
 *                   example: "Jl. Example No. 123"
 *                 countryOrigin:
 *                   type: string
 *                   example: "Indonesia"
 *                 provinceOrigin:
 *                   type: string
 *                   example: "DKI Jakarta"
 *                 cityOrigin:
 *                   type: string
 *                   example: "Jakarta Selatan"
 *                 postalCodeOrigin:
 *                   type: string
 *                   example: "12345"
 *                 schoolProvince:
 *                   type: string
 *                   example: "DKI Jakarta"
 *                 schoolCity:
 *                   type: string
 *                   example: "Jakarta Pusat"
 *                 schoolName:
 *                   type: string
 *                   example: "SMA Negeri 1"
 *                 schoolNameOther:
 *                   type: string
 *                   example: null
 *                 schoolMajor:
 *                   type: string
 *                   example: "IPA"
 *                 schoolDuration:
 *                   type: string
 *                   example: "3 years"
 *                 classType:
 *                   type: string
 *                   example: "Regular"
 *                 schoolYearStart:
 *                   type: integer
 *                   example: 2015
 *                 schoolYearEnd:
 *                   type: integer
 *                   example: 2018
 *                 utbkNumber:
 *                   type: string
 *                   example: "1234567890"
 *                 nisn:
 *                   type: string
 *                   example: "0012345678"
 *                 npsn:
 *                   type: string
 *                   example: "12345678"
 *                 isDisabled:
 *                   type: boolean
 *                   example: false
 *                 disabilityDetail:
 *                   type: string
 *                   example: null
 *                 programChoice1Faculty:
 *                   type: string
 *                   example: "Engineering"
 *                 programChoice1Major:
 *                   type: string
 *                   example: "Computer Science"
 *                 programChoice2Faculty:
 *                   type: string
 *                   example: "Science"
 *                 programChoice2Major:
 *                   type: string
 *                   example: "Mathematics"
 *                 filesSchemaId:
 *                   type: string
 *                   example: "abc123-def456-ghi789"
 *                 feedback:
 *                   type: string
 *                   nullable: true
 *                   example: "Please provide additional documents"
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                   example: "2025-10-15T10:30:00.000Z"
 *                 status:
 *                   type: string
 *                   example: "pending"
 *                 isLocked:
 *                   type: boolean
 *                   example: false
 *                 isPersonalDataLocked:
 *                   type: boolean
 *                   example: false
 *       400:
 *         description: Bad request - Invalid registration ID
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid registration ID"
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
 *       404:
 *         description: Registration not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Registration not found"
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
 */
const getStudentRegistrationById = asyncHandler(async (req, res) => {
  const registrationId = parseInt(req.params.id, 10);

  if (isNaN(registrationId) || registrationId <= 0) {
    const error = new Error('Invalid registration ID');
    error.statusCode = 400;
    throw error;
  }

  const result = await registrationService.getStudentRegistrationById(registrationId);

  res.status(200).json(result);
});

/**
 * @swagger
 * /admin/personaldata/{id}:
 *   get:
 *     summary: Get full personal data details of a single student (Admin only)
 *     description: Retrieve complete personal data information for a specific student by personal data ID. Admin authentication required.
 *     tags: [Admin – Registration Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Personal Data ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Successfully retrieved personal data details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 nik:
 *                   type: string
 *                   example: "1234567890123456"
 *                 fullName:
 *                   type: string
 *                   example: "John Doe"
 *                 lastDiplomaName:
 *                   type: string
 *                   example: "High School Diploma"
 *                 birthPlace:
 *                   type: string
 *                   example: "Jakarta"
 *                 dateOfBirth:
 *                   type: string
 *                   format: date-time
 *                   example: "2000-01-15T00:00:00.000Z"
 *                 gender:
 *                   type: string
 *                   example: "male"
 *                 motherName:
 *                   type: string
 *                   example: "Jane Doe"
 *                 nationality:
 *                   type: string
 *                   example: "Indonesian"
 *                 addressOrigin:
 *                   type: string
 *                   example: "Jl. Example No. 123, Jakarta"
 *                 countryOrigin:
 *                   type: string
 *                   example: "Indonesia"
 *                 registrationId:
 *                   type: integer
 *                   example: 5
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                   example: "2025-10-15T10:30:00.000Z"
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   example: "2025-10-18T14:20:00.000Z"
 *       400:
 *         description: Bad request - Invalid personal data ID
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid personal data ID"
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
 *       404:
 *         description: Personal data not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Personal data not found"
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
 */
const getPersonalDataById = asyncHandler(async (req, res) => {
  const personalDataId = parseInt(req.params.id, 10);

  if (isNaN(personalDataId) || personalDataId <= 0) {
    const error = new Error('Invalid personal data ID');
    error.statusCode = 400;
    throw error;
  }

  const result = await adminPersonalDataService.getPersonalDataById(personalDataId);

  res.status(200).json(result);
});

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
const validateRegistrations = asyncHandler(async (req, res) => {
  const { ids } = req.body;

  if (!ids) {
    return res.status(400).json({
      error: 'Missing required field: ids',
    });
  }

  const result = await validationService.validateRegistrations(ids);

  res.json(result);
});

router.get(
  '/registrations',
  authenticateJWT,
  requireAdmin,
  validatePagination,
  validateRegistrationFilters,
  getStudentRegistrations
);

router.get(
  '/registrations/:id',
  authenticateJWT,
  requireAdmin,
  getStudentRegistrationById
);

router.post(
  '/registrations/validate',
  authenticateJWT,
  requireAdmin,
  validateRegistrations
);

router.get(
  '/personaldata/:id',
  authenticateJWT,
  requireAdmin,
  getPersonalDataById
);

/**
 * @swagger
 * /admin/registration/{id}/feedback:
 *   patch:
 *     summary: Provide feedback on a registration (Admin only)
 *     description: Update the feedback field for a specific registration. The feedbackBy field is automatically derived from the authenticated admin's email. Admin authentication required.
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
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - feedback
 *             properties:
 *               feedback:
 *                 type: string
 *                 description: Feedback message for the registration
 *                 example: "Please provide additional documents for verification"
 *     responses:
 *       200:
 *         description: Feedback successfully updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 feedback:
 *                   type: string
 *                   example: "Please provide additional documents for verification"
 *                 feedbackBy:
 *                   type: string
 *                   example: "admin"
 *       400:
 *         description: Bad request - Invalid registration ID or missing feedback
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Feedback is required"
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
 *       404:
 *         description: Registration not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Registration not found"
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
 */
const provideFeedback = asyncHandler(async (req, res) => {
  const registrationId = parseInt(req.params.id, 10);
  const { feedback } = req.body;

  if (isNaN(registrationId) || registrationId <= 0) {
    const error = new Error('Invalid registration ID');
    error.statusCode = 400;
    throw error;
  }

  if (!feedback || typeof feedback !== 'string' || feedback.trim() === '') {
    const error = new Error('Feedback is required');
    error.statusCode = 400;
    throw error;
  }

  const userEmail = req.user.email;

  const result = await adminFeedbackService.provideFeedback(
    registrationId,
    feedback,
    userEmail
  );

  const responseData = registrationMapper.toFeedbackDTO(result);

  res.status(200).json(responseData);
});

router.patch(
  '/registration/:id/feedback',
  authenticateJWT,
  requireAdmin,
  provideFeedback
);
router.use('/registrations', adminLockController);

router.use('/registration', adminRegistrationResultController);

router.use('/registration', adminRegistrationConfigController);

export default router;
export { getStudentRegistrations, getStudentRegistrationById, getPersonalDataById, validateRegistrations, provideFeedback };
