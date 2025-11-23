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

  const result = await paymentService.getPaymentStatus(
    BillName.REGISTRATION_PAYMENT,
    userId
  );

  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
  const response = {
    billId: result.billId,
    name: result.name,
    status: result.status,
  };

  if (result.latestPayment) {
    response.latestPayment = {
      id: result.latestPayment.id,
      paymentDate: result.latestPayment.paymentDate,
      downloadUrl: result.latestPayment.fileId ? `${baseUrl}/api/files/${result.latestPayment.fileId}` : null,
    };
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
