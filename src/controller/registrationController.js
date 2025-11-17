import express from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import registrationService from '../services/registrationSectionService.js';

const router = express.Router();

/**
 * @swagger
 * /auth/registration/sections:
 *   get:
 *     summary: Get all registration sections structure
 *     description: Retrieve all registration sections with their fields and subsections
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Registration sections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       500:
 *         description: Internal server error
 */
async function getRegistrationSections(req, res) {
  try {
    const sections = await registrationService.getAllSections();

    res.status(200).json({
      success: true,
      message: 'Registration sections retrieved successfully',
      data: sections,
    });
  } catch (error) {
    console.error('Get registration sections error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

/**
 * @swagger
 * /auth/registration/section/{sectionId}:
 *   get:
 *     summary: Get specific registration section by ID
 *     description: Retrieve a specific registration section with its fields and subsections
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: sectionId
 *         in: path
 *         required: true
 *         description: ID of the registration section
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Registration section retrieved successfully
 *       404:
 *         description: Section not found
 *       500:
 *         description: Internal server error
 */
async function getRegistrationSectionById(req, res) {
  try {
    const sectionId = parseInt(req.params.sectionId);

    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    const section = await registrationService.getSectionById(sectionId);

    res.status(200).json({
      success: true,
      message: 'Registration section retrieved successfully',
      data: section,
    });
  } catch (error) {
    console.error('Get registration section error:', error);
    if (error.message.includes('not found')) {
      res.status(404).json({
        error: error.message,
      });
    } else {
      res.status(500).json({
        error: 'Internal server error',
        message: error.message,
      });
    }
  }
}

/**
 * @swagger
 * /auth/registration/formatted-data:
 *   get:
 *     summary: Get formatted registration data by categories
 *     description: Retrieve registration data organized by sections (pendaftaran, program/jurusan, dokumen, etc.)
 *     tags: [Student – Registration]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Registration data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     pendaftaran:
 *                       type: object
 *                     programJurusan:
 *                       type: object
 *                     dokumen:
 *                       type: object
 *                     pendidikanSebelumnya:
 *                       type: object
 *                     informasiTambahan:
 *                       type: object
 *       404:
 *         description: No registration data found
 *       500:
 *         description: Internal server error
 */
async function getFormattedRegistrationData(req, res) {
  try {
    const userId = req.user.id;

    const formattedData =
      await registrationService.getFormattedRegistrationData(userId);

    if (!formattedData) {
      return res.status(404).json({
        success: false,
        message: 'No registration data found for this user',
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Registration data retrieved successfully',
      data: formattedData,
    });
  } catch (error) {
    console.error('Get formatted registration data error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Route definitions
router.get('/sections', authenticateJWT, getRegistrationSections);
router.get('/section/:sectionId', authenticateJWT, getRegistrationSectionById);
router.get('/formatted-data', authenticateJWT, getFormattedRegistrationData);

export default router;
