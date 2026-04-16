import express, { Request, Response, Router } from 'express';
import registrationSectionService from '../services/registrationSectionService.js';
import registrationService from '../services/registrationService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';

const router: Router = express.Router();

interface SectionData {
  [key: string]: any;
}

const getRegistrationSections = asyncHandler(
  async (req: any, res: Response) => {
    const sections = await registrationSectionService.getAllSections();
    return res.status(200).json(sections);
  },
);

const saveSectionData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { sectionId, subsectionId, data } = req.body;

  if (!sectionId || !subsectionId) {
    return res.status(400).json({
      success: false,
      message: 'sectionId and subsectionId are required',
    });
  }

  const result = await registrationSectionService.saveSubsectionData(
    userId,
    sectionId,
    subsectionId,
    data,
  );

  return res.status(200).json({
    success: true,
    message: 'Section data saved successfully',
    data: result,
  });
});

const validateSectionData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { sectionId, data } = req.body;

  if (!sectionId) {
    return res.status(400).json({
      success: false,
      message: 'sectionId is required',
    });
  }

  const validation = await registrationSectionService.validateSectionData(
    sectionId,
    data,
  );

  return res.status(200).json(validation);
});

const submitRegistration = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const registration =
    await registrationService.getStudentRegistrationById(userId);

  return res.status(200).json({
    success: true,
    message: 'Registration submitted successfully',
    data: registration,
  });
});

const getRegistrationSectionById = asyncHandler(
  async (req: any, res: Response) => {
    const { sectionId } = req.params;

    if (!sectionId) {
      return res.status(400).json({
        success: false,
        message: 'sectionId is required',
      });
    }

    const section = await registrationSectionService.getSectionById(sectionId);

    if (!section) {
      return res.status(404).json({
        success: false,
        message: 'Section not found',
      });
    }

    return res.status(200).json(section);
  },
);

const getFormattedRegistrationData = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;

    const registration =
      await registrationService.getStudentRegistrationById(userId);

    return res.status(200).json({
      success: true,
      data: registration,
    });
  },
);

const saveRegistrationSubsection = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const { sectionId, subsectionId, data } = req.body;

    if (!sectionId || !subsectionId) {
      return res.status(400).json({
        success: false,
        message: 'sectionId and subsectionId are required',
      });
    }

    const result = await registrationSectionService.saveSubsectionData(
      userId,
      sectionId,
      subsectionId,
      data,
    );

    return res.status(200).json({
      success: true,
      message: 'Subsection data saved successfully',
      data: result,
    });
  },
);

const saveRegistrationSubsectionById = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const { subsectionId } = req.params;
    const { sectionId, data } = req.body;

    if (!sectionId || !subsectionId) {
      return res.status(400).json({
        success: false,
        message: 'sectionId and subsectionId are required',
      });
    }

    const result = await registrationSectionService.saveSubsectionData(
      userId,
      sectionId,
      subsectionId,
      data,
    );

    return res.status(200).json({
      success: true,
      message: 'Subsection data saved successfully',
      data: result,
    });
  },
);

const saveRegistrationSection = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const { sectionId } = req.params;
    const { data } = req.body;

    if (!sectionId) {
      return res.status(400).json({
        success: false,
        message: 'sectionId is required',
      });
    }

    const result = await registrationSectionService.saveRegistrationData(
      userId,
      parseInt(sectionId),
      data,
    );

    return res.status(200).json({
      success: true,
      message: 'Section data saved successfully',
      data: result,
    });
  },
);

const getStudentRegistrationData = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;

    const registration =
      await registrationService.getStudentRegistrationById(userId);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration data not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: registration,
    });
  },
);

router.get('/sections', authenticateJWT, getRegistrationSections);

router.post('/section/save', authenticateJWT, saveSectionData);

router.post('/section/validate', authenticateJWT, validateSectionData);

router.post('/submit', authenticateJWT, submitRegistration);

export {
  getRegistrationSections,
  getRegistrationSectionById,
  getFormattedRegistrationData,
  saveRegistrationSubsection,
  saveRegistrationSubsectionById,
  saveRegistrationSection,
  getStudentRegistrationData,
};

export default router;
