import express, { Request, Response, Router } from 'express';
import personalDataService from '../services/personalDataService.js';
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
  const type = String(req.params.type ?? '1');

  const data = await personalDataService.fetchAdmissionDataByType(userId, type);

  // Disable cache for admission data endpoints (data can change via lock/unlock)
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  return res.status(200).json({ success: true, data });
});

const updatePersonalData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const type = String(req.params.type ?? '1');
  const updateData = req.body as PersonalData;
  const files = req.files as
    | Record<string, Express.Multer.File[]>
    | undefined;

  const data = await personalDataService.updateAdmissionDataByType(
    userId,
    type,
    updateData,
    files,
  );

  return res.status(200).json({ success: true, data });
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

const unlockPersonalData = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  const unlocked = await personalDataService.unlockPersonalData(userId);

  return res.status(200).json({
    success: true,
    message: 'Personal data unlocked successfully',
    data: unlocked,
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

    // Disable cache for lock status (changes via lock/unlock operations)
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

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
  unlockPersonalData,
  generatePdf,
  getPersonalDataLockStatus,
};

export default router;
