import express, { Request, Response, Router } from 'express';
import paymentService from '../services/paymentService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { safeFileFilter } from '../middleware/upload.js';
import multer, { Multer } from 'multer';
import path from 'path';
import fs from 'fs';

const TEN_MB = 10 * 1024 * 1024;

const router: Router = express.Router();

const uploadsDir = path.join(process.cwd(), 'uploads', 'payments');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req: any, file: any, cb: any) => {
    cb(null, uploadsDir);
  },
  filename: (req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${Date.now()}${ext}`);
  },
});

const upload: Multer = multer({
  storage,
  limits: { fileSize: TEN_MB },
  fileFilter: safeFileFilter,
});

const uploadPaymentProof = asyncHandler(async (req: any, res: Response) => {
  const file = req.file;
  const userId = req.user.id;
  const { billName } = req.body;

  if (!file) {
    return res.status(400).json({
      success: false,
      message: 'No file provided',
    });
  }

  if (!billName) {
    return res.status(400).json({
      success: false,
      message: 'billName is required',
    });
  }

  const fileMetadata = {
    path: file.path,
    id: Math.random(),
  };

  const result = await paymentService.uploadPaymentProof(
    billName,
    userId,
    fileMetadata,
  );
  return res.status(201).json(result);
});

const getPaymentStatusByAdmissionPath = asyncHandler(
  async (req: any, res: Response) => {
    const userId = req.user.id;
    const { admissionPathId, billName } = req.query;

    if (!admissionPathId) {
      return res.status(400).json({
        success: false,
        message: 'admissionPathId is required',
      });
    }

    const result = await paymentService.getPaymentStatusByAdmissionPath(
      billName || 'default_bill',
      userId,
      Number(admissionPathId),
    );
    return res.status(200).json(result);
  },
);

const getPaymentStatus = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;
  const { admissionPathId, billName } = req.query;

  if (!admissionPathId || !billName) {
    return res.status(400).json({
      success: false,
      message: 'admissionPathId and billName are required',
    });
  }

  const result = await paymentService.getPaymentStatusByAdmissionPath(
    billName,
    userId,
    Number(admissionPathId),
  );
  return res.status(200).json(result);
});

router.post(
  '/upload-proof',
  authenticateJWT,
  upload.single('file'),
  uploadPaymentProof,
);

router.get(
  '/status/:admissionPathId',
  authenticateJWT,
  getPaymentStatusByAdmissionPath,
);

router.get('/status', authenticateJWT, getPaymentStatus);

export default router;
