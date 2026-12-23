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

const mapPaymentResponse = (payment: any, baseUrl: string) => {
  const bill = payment.bill || {};
  const user = bill.user || {};
  const regData = user.registrationData;
  const student = user.students?.[0];

  const studentName =
    student?.name ||
    regData?.fullName ||
    (user.email ? user.email.split('@')[0] : 'Pengguna');
  const nim =
    student?.studentDataId ||
    (user.role === 'student' || (bill.name || '').toLowerCase().includes('ukt')
      ? `2026${String(user.id).padStart(4, '0')}`
      : null);

  // Determine amount
  const isUkt = (bill.name || '').toLowerCase().includes('ukt');
  const amount = regData?.tuitionFee
    ? Math.round(regData.tuitionFee)
    : isUkt
    ? 5000000
    : 500000;

  const rawStatus = (bill.status || 'PENDING_VERIFICATION').toUpperCase();
  let uiStatus = 'pending';
  if (rawStatus === 'VERIFIED' || rawStatus === 'PAID') {
    uiStatus = 'confirmed';
  } else if (rawStatus === 'REJECTED') {
    uiStatus = 'rejected';
  } else if (rawStatus === 'UNPAID') {
    uiStatus = 'unpaid';
  }

  return {
    id: payment.id,
    billId: payment.billId,
    billName: bill.name || 'Tagihan',
    billStatus: bill.status || 'PENDING_VERIFICATION',
    status: uiStatus,
    rawStatus,
    amount,
    amountFormatted: `Rp ${amount.toLocaleString('id-ID')}`,
    userId: user.id,
    userEmail: user.email,
    user: {
      id: user.id,
      email: user.email,
      name: studentName,
      fullName: studentName,
      nim,
    },
    proofFileDownloadUrl: payment.paymentProofFileId
      ? `${baseUrl}/api/files/${payment.paymentProofFileId}`
      : null,
    paymentProofFilePath: payment.paymentProofFilePath || null,
    paymentDate: payment.paymentDate,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
};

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
  const result = payments.map((payment: any) => mapPaymentResponse(payment, baseUrl));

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
  const result = mapPaymentResponse(payment, baseUrl);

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
    ...mapPaymentResponse(payment, baseUrl),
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

const getEligibleBills = asyncHandler(async (_req: any, res: Response) => {
  const result = await adminPaymentService.getEligibleBills();
  res.status(200).json({ success: true, data: result });
});

const searchStudents = asyncHandler(async (req: any, res: Response) => {
  const q = String(req.query.q || '');
  const result = await adminPaymentService.searchStudents(q);
  res.status(200).json({ success: true, data: result });
});

const recordManualPayment = asyncHandler(async (req: any, res: Response) => {
  const { billId, amount, paymentMethod, paymentDate, referenceNote, paymentProofFileId } = req.body;

  if (!billId) {
    return res.status(400).json({ success: false, message: 'ID Tagihan (billId) wajib diisi.' });
  }

  const adminId = (req as any).user.id;
  const result = await adminPaymentService.recordManualPayment({
    billId: Number(billId),
    amount: amount ? Number(amount) : undefined,
    paymentMethod: paymentMethod || 'CASH',
    paymentDate,
    referenceNote,
    paymentProofFileId,
    adminId,
  });

  return res.status(200).json(result);
});

const createHeregistrasiBill = asyncHandler(async (req: any, res: Response) => {
  const { userId, termName, amount } = req.body;

  if (!userId) {
    return res.status(400).json({ success: false, message: 'User ID mahasiswa wajib diisi.' });
  }

  const adminId = (req as any).user.id;
  const result = await adminPaymentService.createHeregistrasiBill({
    userId: Number(userId),
    termName,
    amount: amount ? Number(amount) : undefined,
    adminId,
  });

  return res.status(200).json(result);
});

router.patch(
  '/registration/:id/feedback',
  authenticateJWT,
  requireAdmin,
  provideFeedback,
);

router.get('/payments', authenticateJWT, requireAdmin, getPayments);
router.get('/payments/eligible-bills', authenticateJWT, requireAdmin, getEligibleBills);
router.get('/payments/students-search', authenticateJWT, requireAdmin, searchStudents);
router.post('/payments/manual', authenticateJWT, requireAdmin, recordManualPayment);
router.post('/bills/heregistrasi', authenticateJWT, requireAdmin, createHeregistrasiBill);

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
