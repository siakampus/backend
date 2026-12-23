import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { PrismaClient } from '../../generated/prisma/index.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';

const router: Router = express.Router();
const prisma = new PrismaClient();

/**
 * GET /user/bill/status
 * Get current user's bill status for admission dashboard.
 * Returns: hasBill (boolean), billStatus (string), paymentStatus (string)
 */
const getBillStatus = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  // Find most recent bill for this user
  const bill = await prisma.bill.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      payments: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!bill) {
    // No bill created yet
    return res.status(200).json({
      success: true,
      data: {
        hasBill: false,
        billStatus: null,
        paymentStatus: null,
      },
    });
  }

  // Bill exists — check status
  const payment = bill.payments[0];
  const billStatus = bill.status;
  const paymentStatus = payment ? 'paid' : 'unpaid';

  const isVerified = billStatus === PaymentStatus.VERIFIED || billStatus === 'PAID';

  return res.status(200).json({
    success: true,
    data: {
      hasBill: true,
      billId: bill.id,
      billName: bill.name,
      billStatus, // PENDING_VERIFICATION | VERIFIED | REJECTED
      paymentStatus: isVerified ? 'paid' : payment ? 'paid' : 'unpaid',
      isVerified,
      amount: 500000,
      paymentDate: payment?.paymentDate || payment?.createdAt || null,
      createdAt: bill.createdAt,
      updatedAt: bill.updatedAt,
    },
  });
});

router.get('/status', getBillStatus);

export default router;
