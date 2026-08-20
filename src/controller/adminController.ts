import express, { Request, Response, Router } from 'express';
import registrationService from '../services/registrationService.js';
import adminPersonalDataService from '../services/adminPersonalDataService.js';
import validationService from '../services/validationService.js';
import adminFeedbackService from '../services/adminFeedbackService.js';
import adminPaymentService from '../services/adminPaymentService.js';
import registrationMapper from '../dto/registrationMapper.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/roleAuth.js';
import {
  validatePagination,
  validateRegistrationFilters,
} from '../middleware/validation.js';
import adminRegistrationResultController from './adminRegistrationResultController.js';
import adminLockController from './adminLockController.js';
import adminRegistrationConfigController from './AdminRegistrationConfigController.js';

const router: Router = express.Router();

const getStudentRegistrations = asyncHandler(
  async (req: any, res: Response) => {
    const { skip, take } = req.pagination;
    const filters = req.filters;

    const result = await registrationService.getStudentRegistrations({
      skip,
      take,
      filters,
    });

    return res.status(200).json(result);
  },
);

const getStudentRegistrationById = asyncHandler(
  async (req: any, res: Response) => {
    const registrationId = parseInt(req.params.id, 10);

    if (isNaN(registrationId) || registrationId <= 0) {
      const error = new Error('Invalid registration ID');
      (error as any).statusCode = 400;
      throw error;
    }

    const result =
      await registrationService.getStudentRegistrationById(registrationId);

    return res.status(200).json(result);
  },
);

const getPersonalDataById = asyncHandler(async (req: any, res: Response) => {
  const personalDataId = parseInt(req.params.id, 10);

  if (isNaN(personalDataId) || personalDataId <= 0) {
    const error = new Error('Invalid personal data ID');
    (error as any).statusCode = 400;
    throw error;
  }

  const result =
    await adminPersonalDataService.getPersonalDataById(personalDataId);

  return res.status(200).json(result);
});

const validateRegistrations = asyncHandler(async (req: any, res: Response) => {
  const { registrationIds } = req.body;

  if (!registrationIds) {
    res.status(400).json({
      error: 'Missing required field: registrationIds',
    });
    return;
  }

  const result = await validationService.validateRegistrations(registrationIds);

  res.json(result);
});

router.get(
  '/registrations',
  authenticateJWT,
  requireAdmin,
  validatePagination,
  validateRegistrationFilters,
  getStudentRegistrations,
);

router.get(
  '/registrations/:id',
  authenticateJWT,
  requireAdmin,
  getStudentRegistrationById,
);

router.post(
  '/registrations/validate',
  authenticateJWT,
  requireAdmin,
  validateRegistrations,
);

router.get(
  '/personaldata/:id',
  authenticateJWT,
  requireAdmin,
  getPersonalDataById,
);

const provideFeedback = asyncHandler(async (req: any, res: Response) => {
  const registrationId = parseInt(req.params.id, 10);
  const { feedback } = req.body;

  if (isNaN(registrationId) || registrationId <= 0) {
    const error = new Error('Invalid registration ID');
    (error as any).statusCode = 400;
    throw error;
  }

  if (!feedback || typeof feedback !== 'string' || feedback.trim() === '') {
    const error = new Error('Feedback is required');
    (error as any).statusCode = 400;
    throw error;
  }

  const userEmail = (req as any).user.email;

  const result = await adminFeedbackService.provideFeedback(
    registrationId,
    feedback,
    userEmail,
  );

  const responseData = registrationMapper.toFeedbackDTO(result);

  res.status(200).json(responseData);
});

const getPayments = asyncHandler(async (req: any, res: Response) => {
  const { billName, status } = req.query;
  const filters: any = {};

  if (billName) {
    filters.billName = billName;
  }
  if (status) {
    filters.status = status;
  }

  const payments = await adminPaymentService.getAllPayments(filters);

  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
  const result = payments.map((payment: any) => ({
    id: payment.id,
    billId: payment.billId,
    billName: payment.bill.name,
    billStatus: payment.bill.status,
    userId: payment.bill.user.id,
    userEmail: payment.bill.user.email,
    proofFileDownloadUrl: payment.paymentProofFileId
      ? `${baseUrl}/api/files/${payment.paymentProofFileId}`
      : null,
    paymentDate: payment.paymentDate,
    createdAt: payment.createdAt,
  }));

  res.status(200).json(result);
});

const getPaymentById = asyncHandler(async (req: any, res: Response) => {
  const paymentId = Number.parseInt(req.params.paymentId, 10);

  if (Number.isNaN(paymentId) || paymentId <= 0) {
    const error = new Error('Invalid payment ID');
    (error as any).statusCode = 400;
    throw error;
  }

  const payment = await adminPaymentService.getPaymentById(paymentId);

  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
  const result = {
    id: payment.id,
    billId: payment.billId,
    billName: payment.bill.name,
    billStatus: payment.bill.status,
    userId: payment.bill.user.id,
    userEmail: payment.bill.user.email,
    proofFileDownloadUrl: payment.paymentProofFileId
      ? `${baseUrl}/api/files/${payment.paymentProofFileId}`
      : null,
    paymentDate: payment.paymentDate,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };

  res.status(200).json(result);
});

const confirmPayment = asyncHandler(async (req: any, res: Response) => {
  const paymentId = Number.parseInt(req.params.paymentId, 10);

  if (Number.isNaN(paymentId) || paymentId <= 0) {
    const error = new Error('Invalid payment ID');
    (error as any).statusCode = 400;
    throw error;
  }

  const adminId = (req as any).user.id;
  const payment = await adminPaymentService.confirmPayment(paymentId, adminId);

  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
  const result = {
    id: payment.id,
    billId: payment.billId,
    billName: payment.bill.name,
    billStatus: payment.bill.status,
    userId: payment.bill.user.id,
    userEmail: payment.bill.user.email,
    proofFileDownloadUrl: payment.paymentProofFileId
      ? `${baseUrl}/api/files/${payment.paymentProofFileId}`
      : null,
    paymentDate: payment.paymentDate,
    message: 'Payment confirmed successfully',
  };

  res.status(200).json(result);
});

const markBillAsPaidForTesting = asyncHandler(async (req: any, res: Response) => {
  const userId = Number.parseInt(req.params.userId, 10);

  if (Number.isNaN(userId) || userId <= 0) {
    const error = new Error('Invalid user ID');
    (error as any).statusCode = 400;
    throw error;
  }

  const adminId = (req as any).user.id;
  const result = await adminPaymentService.markBillAsPaidForTesting(userId, adminId);

  res.status(200).json({
    success: true,
    message: result.message,
    data: {
      billId: result.bill.id,
      billName: result.bill.name,
      billStatus: result.bill.status,
      userId: result.bill.userId,
      paymentId: result.payment?.id,
    },
  });
});

router.patch(
  '/registration/:id/feedback',
  authenticateJWT,
  requireAdmin,
  provideFeedback,
);

router.get('/payments', authenticateJWT, requireAdmin, getPayments);

router.get(
  '/payments/:paymentId',
  authenticateJWT,
  requireAdmin,
  getPaymentById,
);

router.patch(
  '/payments/:paymentId/confirm',
  authenticateJWT,
  requireAdmin,
  confirmPayment,
);

// Testing bypass: mark bill as paid without payment proof
router.post(
  '/bills/:userId/mark-paid-test',
  authenticateJWT,
  requireAdmin,
  markBillAsPaidForTesting,
);

router.use('/registrations', adminLockController);

router.use('/registration', adminRegistrationResultController);

router.use('/registration', adminRegistrationConfigController);

export default router;
export {
  getStudentRegistrations,
  getStudentRegistrationById,
  getPersonalDataById,
  validateRegistrations,
  provideFeedback,
  getPayments,
  getPaymentById,
  confirmPayment,
  markBillAsPaidForTesting,
};
