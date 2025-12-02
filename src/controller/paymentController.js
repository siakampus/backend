import express from 'express';
import { authenticateJWT, requireGuest } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/fileUpload.js';
import paymentService from '../services/paymentService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { BillName } from '../enums/BillName.js';

const router = express.Router();

const uploadPayment = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  if (!req.fileMetadata) {
    const error = new Error('No file uploaded');
    error.statusCode = 400;
    throw error;
  }

  const result = await paymentService.uploadPaymentProof(
    BillName.REGISTRATION_PAYMENT,
    userId,
    req.fileMetadata
  );

  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
  res.status(201).json({
    paymentId: result.payment.id,
    fileUrl: `${baseUrl}/api/files/${result.fileId}`,
    status: result.payment.bill.status,
  });
});

const getPaymentStatus = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { admissionPathId } = req.query;
  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';

  if (!admissionPathId) {
    const error = new Error('Missing required parameter: admissionPathId');
    error.statusCode = 400;
    throw error;
  }

  const id = parseInt(admissionPathId, 10);
  if (isNaN(id) || id < 1) {
    const error = new Error('Invalid admissionPathId parameter');
    error.statusCode = 400;
    throw error;
  }

  const result = await paymentService.getPaymentStatusByAdmissionPath(
    BillName.REGISTRATION_PAYMENT,
    userId,
    id
  );

  const response = {
    billName: result.billName,
    status: result.status,
  };

  if (result.payment) {
    response.payment = {
      id: result.payment.id,
      paymentDate: result.payment.paymentDate,
      fileUrl: result.payment.fileUrl ? `${baseUrl}/api/files/${result.payment.fileUrl}` : null,
    };
  } else {
    response.payment = null;
  }

  res.status(200).json(response);
});

router.post(
  '/upload',
  authenticateJWT,
  requireGuest,
  uploadSingle('file'),
  uploadPayment
);

router.get(
  '/status',
  authenticateJWT,
  requireGuest,
  getPaymentStatus
);

export default router;
