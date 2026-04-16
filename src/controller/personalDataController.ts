import express, { Request, Response, Router } from 'express';
import personalDataService from '../services/personalDataService.js';
import personalDataMapper from '../dto/personalDataMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';

const router: Router = express.Router();

interface PersonalData {
  fullName?: string;
  birthDate?: string;
  phone?: string;
  address?: string;
  province?: string;
  regency?: string;
  district?: string;
  village?: string;
  businessFieldId?: number;
  schoolOriginId?: number;
  educationLevelId?: number;
  majorId?: number;
  contactEmail?: string;
  contactPhone?: string;
  fatherName?: string;
  motherName?: string;
  documentFileId?: string;
}

const getPersonalData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const personalData = await personalDataService.fetchPersonalData(userId);

  if (!personalData) {
    return res.status(404).json({
      success: false,
      message: 'Personal data not found',
    });
  }

  const mappedData = personalDataMapper.toDetailDTO(personalData);
  return res.status(200).json(mappedData);
});

const updatePersonalData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const updateData = req.body as PersonalData;

  const updatedData = await personalDataService.updatePersonalData(
    userId,
    updateData,
  );

  const mappedData = personalDataMapper.toDetailDTO(updatedData);
  return res.status(200).json(mappedData);
});

const updateContactData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { contactEmail, contactPhone, fatherName, motherName } = req.body;

  const updatedData = await personalDataService.updateContactData(userId, {
    contactEmail,
    contactPhone,
    fatherName,
    motherName,
  });

  return res.status(200).json(updatedData);
});

const updateDocumentData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { documentFileId } = req.body;

  const updatedData = await personalDataService.updateDocumentData(
    userId,
    documentFileId,
  );

  return res.status(200).json(updatedData);
});

const lockPersonalData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const locked = await personalDataService.lockPersonalData(userId);

  return res.status(200).json({
    success: true,
    message: 'Personal data locked successfully',
    data: locked,
  });
});

const generatePdf = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const personalData = await personalDataService.fetchPersonalData(userId);

  if (!personalData) {
    return res.status(404).json({
      success: false,
      message: 'Personal data not found',
    });
  }

  // PDF generation would be implemented here
  return res.status(200).json({
    success: true,
    message: 'PDF generated successfully',
  });
});

const getPersonalDataLockStatus = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;

    const status = await personalDataService.getPersonalDataLockStatus(userId);

    return res.status(200).json({
      success: true,
      data: status,
    });
  },
);

router.get('/', authenticateJWT, getPersonalData);

router.patch('/', authenticateJWT, updatePersonalData);

router.patch('/contact', authenticateJWT, updateContactData);

router.patch('/document', authenticateJWT, updateDocumentData);

export {
  getPersonalData,
  updatePersonalData,
  lockPersonalData,
  generatePdf,
  getPersonalDataLockStatus,
};

export default router;
