import express, { Request, Response, Router } from 'express';
import registrationSectionService from '../services/registrationSectionService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';

const router: Router = express.Router();

const getSubsectionData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { sectionId, subsectionId } = req.params;

  if (!subsectionId || !sectionId) {
    return res.status(400).json({
      success: false,
      message: 'sectionId and subsectionId are required',
    });
  }

  const subsectionData = await registrationSectionService.getSubsectionById(
    Number(sectionId),
    Number(subsectionId),
  );

  return res.status(200).json(subsectionData);
});

const saveSubsectionData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { sectionId, subsectionId, data } = req.body;

  if (!subsectionId || !sectionId) {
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
});

const validateSubsectionData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { sectionId, subsectionId } = req.params;
  const data = req.body;

  if (!subsectionId || !sectionId) {
    return res.status(400).json({
      success: false,
      message: 'sectionId and subsectionId are required',
    });
  }

  const subsection = await registrationSectionService.getSubsectionById(
    Number(sectionId),
    Number(subsectionId),
  );

  const validation = registrationSectionService.validateSubsectionData(
    subsection,
    data,
  );

  return res.status(200).json(validation);
});

router.get('/:subsectionId', authenticateJWT, getSubsectionData);

router.post('/save', authenticateJWT, saveSubsectionData);

router.post('/:subsectionId/validate', authenticateJWT, validateSubsectionData);

export default router;
