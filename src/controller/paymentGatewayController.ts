import express, { Request, Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import virtualAccountService from '../framework/payment/virtualAccountService.js';

const router: Router = express.Router();

/**
 * GET /api/payment/banks
 * List all supported partner banks with their prefixes, logos, and instructions.
 */
router.get(
  '/banks',
  asyncHandler(async (req: Request, res: Response) => {
    const banks = virtualAccountService.getAvailableBanks();
    return res.status(200).json({
      success: true,
      data: banks,
    });
  }),
);

/**
 * GET /api/payment/my-bill
 * Get the current student / applicant's active bill and their Virtual Accounts
 * generated for all partner banks based on their NIM (UGM style).
 */
router.get(
  '/my-bill',
  authenticateJWT,
  asyncHandler(async (req: any, res: Response) => {
    const userId = req.user.id;
    const billId = req.query.billId ? parseInt(req.query.billId as string, 10) : undefined;

    const data = await virtualAccountService.getStudentVirtualAccounts(userId, billId);

    return res.status(200).json({
      success: true,
      data,
    });
  }),
);

/**
 * POST /api/payment/va/inquiry
 * Bank inquiry simulation (e.g. ATM or Mobile Banking entering VA number)
 * Body: { vaNumber: string }
 */
router.post(
  '/va/inquiry',
  asyncHandler(async (req: Request, res: Response) => {
    const { vaNumber } = req.body;

    if (!vaNumber) {
      return res.status(400).json({
        success: false,
        message: 'Nomor Virtual Account (vaNumber) wajib diisi.',
      });
    }

    try {
      const result = await virtualAccountService.inquiryByVa(String(vaNumber).trim());
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      return res.status(404).json({
        success: false,
        message: err.message || 'Nomor Virtual Account tidak valid atau tidak ditemukan.',
      });
    }
  }),
);

/**
 * POST /api/payment/va/pay
 * Execute payment via Virtual Account
 * Can be called by student (simulated payment) or automated bank callback.
 * Body: { vaNumber: string, bankCode?: string, billId?: number, amount?: number }
 */
router.post(
  '/va/pay',
  authenticateJWT,
  asyncHandler(async (req: any, res: Response) => {
    const userId = req.user.id;
    const { vaNumber, bankCode, billId, amount } = req.body;

    if (!vaNumber) {
      return res.status(400).json({
        success: false,
        message: 'Nomor Virtual Account (vaNumber) wajib disertakan untuk melakukan pembayaran.',
      });
    }

    try {
      const result = await virtualAccountService.processPayment({
        userId,
        vaNumber: String(vaNumber).trim(),
        bankCode,
        billId: billId ? Number(billId) : undefined,
        amount: amount ? Number(amount) : undefined,
      });

      return res.status(200).json({
        success: true,
        message: result.message,
        data: result,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Gagal memproses pembayaran via Virtual Account.',
      });
    }
  }),
);

/**
 * GET /api/payment/receipt/:billId
 * Get official Bukti Registrasi / Pembayaran data (UGM Simaster format).
 */
router.get(
  '/receipt/:billId',
  authenticateJWT,
  asyncHandler(async (req: any, res: Response) => {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';
    const billId = parseInt(req.params.billId, 10);

    if (isNaN(billId) || billId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'ID Tagihan tidak valid.',
      });
    }

    try {
      const receipt = await virtualAccountService.getBuktiRegistrasi(billId, userId, isAdmin);
      return res.status(200).json({
        success: true,
        data: receipt,
      });
    } catch (err: any) {
      return res.status(404).json({
        success: false,
        message: err.message || 'Bukti registrasi tidak ditemukan.',
      });
    }
  }),
);

/**
 * GET /api/payment/history
 * Get student's complete registration and payment history (like UGM Simaster Heregistrasi).
 */
router.get(
  '/history',
  authenticateJWT,
  asyncHandler(async (req: any, res: Response) => {
    const userId = req.user.id;

    try {
      const history = await virtualAccountService.getStudentRegistrationHistory(userId);
      return res.status(200).json({
        success: true,
        data: history,
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Gagal mengambil riwayat registrasi.',
      });
    }
  }),
);

export default router;
