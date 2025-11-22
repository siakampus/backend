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

const validateRegistrations = asyncHandler(async (req, res) => {
  const { registrationIds } = req.body;

  if (!registrationIds) {
    return res.status(400).json({
      error: 'Missing required field: registrationIds',
    });
  }

  const result = await validationService.validateRegistrations(registrationIds);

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
