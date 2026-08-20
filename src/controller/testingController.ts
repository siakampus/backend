import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';
import { PrismaClient } from '../../generated/prisma/index.js';

const router: Router = express.Router();
const prisma = new PrismaClient();

/**
 * POST /testing/bypass-payment
 * Mark current user's bill as paid/verified for testing purposes.
 * No admin role required - any authenticated user can bypass their own payment.
 */
const bypassPayment = asyncHandler(async (req: any, res: Response) => {
  const userId = req.user.id;

  // Find or create bill for current user
  let bill = await prisma.bill.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  if (!bill) {
    // Create new bill if none exists
    bill = await prisma.bill.create({
      data: {
        userId,
        name: 'Test Bill (Self-Service Bypass)',
        status: PaymentStatus.VERIFIED,
        createdBy: userId,
        updatedBy: userId,
        recordStatus: 'active',
      },
    });
  } else {
    // Update existing bill to VERIFIED
    bill = await prisma.bill.update({
      where: { id: bill.id },
      data: {
        status: PaymentStatus.VERIFIED,
        updatedBy: userId,
      },
    });
  }

  // Create dummy payment record if none exists
  let payment = await prisma.payment.findFirst({
    where: { billId: bill.id },
  });

  if (!payment) {
    payment = await prisma.payment.create({
      data: {
        billId: bill.id,
        paymentProofFilePath: 'self-service-bypass-testing',
        paymentDate: new Date(),
        createdBy: userId,
        updatedBy: userId,
        recordStatus: 'active',
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Payment bypassed successfully for testing',
    data: {
      billId: bill.id,
      billName: bill.name,
      billStatus: bill.status,
      paymentId: payment.id,
    },
  });
});

router.post('/bypass-payment', bypassPayment);

export default router;
