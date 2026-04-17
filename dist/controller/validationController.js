import express from 'express';
import validationService from '../services/validationService.js';
import validationMapper from '../dto/validationMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
const router = express.Router();
const validateRegistration = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { registrationId } = req.body;
    if (!registrationId) {
        res.status(400).json({
            success: false,
            message: 'registrationId is required',
        });
        return;
    }
    const validation = await validationService.validateRegistrations([
        registrationId,
    ]);
    const mappedResponse = validationMapper.toValidationResultDTO(validation.validated, validation.failed);
    res.status(200).json(mappedResponse);
});
const validateMultipleRegistrations = asyncHandler(async (req, res) => {
    const { registrationIds } = req.body;
    if (!registrationIds || !Array.isArray(registrationIds)) {
        res.status(400).json({
            success: false,
            message: 'registrationIds array is required',
        });
        return;
    }
    const validation = await validationService.validateRegistrations(registrationIds);
    const mappedResponse = validationMapper.toValidationResultDTO(validation.validated, validation.failed);
    res.status(200).json(mappedResponse);
});
const validateStudentRegistration = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const validation = await validationService.validateRegistrations([userId]);
    const mappedResponse = validationMapper.toValidationResultDTO(validation.validated, validation.failed);
    res.status(200).json(mappedResponse);
});
const getValidationRules = asyncHandler(async (req, res) => {
    const { admissionPathId } = req.query;
    const rules = {
        admissionPathId,
        rules: [
            {
                field: 'email',
                type: 'string',
                required: true,
                message: 'Email is required',
            },
            {
                field: 'password',
                type: 'string',
                minLength: 8,
                required: true,
                message: 'Password must be at least 8 characters',
            },
            {
                field: 'sections',
                type: 'array',
                required: true,
                message: 'All sections must be completed',
            },
        ],
    };
    res.status(200).json(rules);
});
router.post('/validate', authenticateJWT, validateRegistration);
router.post('/validate-batch', authenticateJWT, requireAdmin, validateMultipleRegistrations);
router.post('/validate-student', authenticateJWT, validateStudentRegistration);
router.get('/rules', getValidationRules);
export default router;
