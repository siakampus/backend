import express from 'express';
import { authenticateJWT } from '../middleware/auth.js';
import registrationService from '../services/registrationSectionService.js';
import { PrismaClient } from '../../generated/prisma/index.js';

const prisma = new PrismaClient();
const router = express.Router();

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

async function saveRegistrationSubsection(req, res) {
  try {
    const userId = req.user.id;
    const sectionId = parseInt(req.params.sectionId);
    const subsectionName = req.params.subsectionName;
    const { fields } = req.body;

    // Validate input
    if (!sectionId || isNaN(sectionId)) {
      return res.status(400).json({
        error: 'Invalid section ID',
      });
    }

    if (!subsectionName) {
      return res.status(400).json({
        error: 'Subsection name is required',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student or guest (allow guest for testing)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest'].includes(user.role)) {
      return res.status(403).json({
        error: 'Access denied. Student role required.',
      });
    }

    // Use the service to save subsection data by name
    const result = await registrationService.saveSubsectionDataByName(
      userId,
      sectionId,
      subsectionName,
      fields
    );

    res.status(200).json({
      success: true,
      message: `Registration subsection '${subsectionName}' data saved successfully.`,
      sectionId,
      subsectionName,
      data: result.data,
      validation: result.validation,
      subsection: result.subsection,
    });
  } catch (error) {
    console.error('Save registration subsection error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Save registration data for a specific subsection by ID
async function saveRegistrationSubsectionById(req, res) {
  try {
    const { sectionId, subsectionId } = req.params;
    const { fields } = req.body;
    const userId = req.user.id;

    // Validate section ID
    const sectionIdNum = parseInt(sectionId);
    if (isNaN(sectionIdNum)) {
      return res.status(400).json({
        error: 'Invalid section ID format',
      });
    }

    // Validate subsection ID
    const subsectionIdNum = parseInt(subsectionId);
    if (isNaN(subsectionIdNum)) {
      return res.status(400).json({
        error: 'Invalid subsection ID format',
      });
    }

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({
        error: 'Invalid fields data',
      });
    }

    // Check if user is a student or guest (allow guest for testing)
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !['student', 'guest'].includes(user.role)) {
      return res.status(403).json({
        error: 'Access denied. Student role required.',
      });
    }

    // Use the service to save subsection data by ID
    const result = await registrationService.saveSubsectionDataById(
      userId,
      sectionIdNum,
      subsectionIdNum,
      fields
    );

    res.status(200).json({
      success: true,
      message: `Registration subsection data saved successfully.`,
      sectionId,
      subsectionId,
      data: result.data,
      validation: result.validation,
      subsection: result.subsection,
    });
  } catch (error) {
    console.error('Save registration subsection by ID error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message,
    });
  }
}

// Route definitions
router.get('/sections', authenticateJWT, getRegistrationSections);
router.get('/section/:sectionId', authenticateJWT, getRegistrationSectionById);
router.get('/formatted-data', authenticateJWT, getFormattedRegistrationData);
// Primary route using subsection ID
router.post(
  '/section/:sectionId/subsection/:subsectionId/save',
  authenticateJWT,
  saveRegistrationSubsectionById
);
// Backward compatibility route using subsection name
router.post(
  '/section/:sectionId/subsection/name/:subsectionName/save',
  authenticateJWT,
  saveRegistrationSubsection
);

export default router;
