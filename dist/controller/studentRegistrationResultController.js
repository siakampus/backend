import express from 'express';
import studentRegistrationResultService from '../services/studentRegistrationResultService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
const router = express.Router();
const getRegistrationResult = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const result = await studentRegistrationResultService.getRegistrationResult(userId);
    if (!result) {
        return res.status(404).json({
            success: false,
            message: 'Registration result not found',
        });
    }
    return res.status(200).json({
        success: true,
        data: result,
    });
});
const getDetailedResult = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { admissionPathId } = req.query;
    if (!admissionPathId) {
        return res.status(400).json({
            success: false,
            message: 'admissionPathId is required',
        });
    }
    const result = await studentRegistrationResultService.getRegistrationResult(userId);
    if (!result) {
        return res.status(404).json({
            success: false,
            message: 'Registration result not found',
        });
    }
    return res.status(200).json({
        success: true,
        data: result,
        admissionPathId: Number(admissionPathId),
    });
});
router.get('/result', authenticateJWT, getRegistrationResult);
router.get('/details', authenticateJWT, getDetailedResult);
export { getRegistrationResult as getStudentRegistrationResult };
export default router;
