import express from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import admissionPathService from '../services/admissionPathService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
const router = express.Router();
const getActiveAdmissionPaths = asyncHandler(async (req, res) => {
    const paths = await admissionPathService.getActiveAdmissionPaths();
    res.status(200).json(paths);
});
const selectAdmissionPath = asyncHandler(async (req, res) => {
    const { admissionPathId } = req.body;
    const userId = req.user.id;
    if (!admissionPathId) {
        const error = new Error('admissionPathId is required');
        error.statusCode = 400;
        throw error;
    }
    const result = await admissionPathService.selectAdmissionPath(userId, admissionPathId);
    res.status(201).json(result);
});
const getSelectedAdmissionPath = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const result = await admissionPathService.getSelectedAdmissionPath(userId);
    res.status(200).json(result);
});
const getAllAdmissionPaths = asyncHandler(async (req, res) => {
    const skip = parseInt(req.query.skip) || 0;
    const take = parseInt(req.query.take) || 10;
    const result = await admissionPathService.getAllAdmissionPaths(skip, take);
    res.status(200).json(result);
});
router.get('/active', getActiveAdmissionPaths);
router.post('/select', authenticateJWT, selectAdmissionPath);
router.get('/selected', authenticateJWT, getSelectedAdmissionPath);
router.get('/', authenticateJWT, requireAdmin, getAllAdmissionPaths);
export default router;
