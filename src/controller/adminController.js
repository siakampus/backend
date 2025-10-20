import express from 'express';
import registrationService from '../services/registrationService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import { validatePagination, validateRegistrationFilters } from '../middleware/validation.js';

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

