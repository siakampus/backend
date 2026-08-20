import paymentRepository from '../repositories/paymentRepository.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';

interface AllPaymentsFilter {
  billName?: string;
  status?: string;
}

class AdminPaymentService {
  async getAllPayments(filters: AllPaymentsFilter): Promise<any[]> {
    return await paymentRepository.findAllPayments(filters);
  }

  async getPaymentById(paymentId: number): Promise<any> {
    const payment = await paymentRepository.findPaymentById(paymentId);

    if (!payment) {
      const error = new Error('Payment not found');
      (error as any).statusCode = 404;
      throw error;
    }

    return payment;
  }

  async confirmPayment(paymentId: number, adminId: number): Promise<any> {
    const payment = await paymentRepository.findPaymentById(paymentId);

    if (!payment) {
      const error = new Error('Payment not found');
      (error as any).statusCode = 404;
      throw error;
    }

    if (payment.bill.status !== PaymentStatus.PENDING_VERIFICATION) {
      const error = new Error('Only pending payments can be confirmed');
      (error as any).statusCode = 400;
      throw error;
    }

    await paymentRepository.updatePaymentStatus(paymentId, adminId);
    await paymentRepository.updateBillStatus(
      payment.billId,
      PaymentStatus.VERIFIED,
    );

    return await paymentRepository.findPaymentById(paymentId);
  }

  /**
   * Mark bill as paid/verified for testing purposes (bypass payment proof).
   * Creates or updates bill + payment record to VERIFIED status.
   */
  async markBillAsPaidForTesting(userId: number, adminId: number): Promise<any> {
    const prisma = (paymentRepository as any).prisma;
    
    // Find or create bill for this user
    let bill = await prisma.bill.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (!bill) {
      // Create new bill if none exists
      bill = await prisma.bill.create({
        data: {
          userId,
          name: 'Test Bill (Admin Override)',
          status: PaymentStatus.VERIFIED,
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
        },
      });
    } else {
      // Update existing bill to VERIFIED
      bill = await prisma.bill.update({
        where: { id: bill.id },
        data: {
          status: PaymentStatus.VERIFIED,
          updatedBy: adminId,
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
          paymentProofFilePath: 'admin-override-testing',
          paymentDate: new Date(),
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
        },
      });
    }

    return { 
      bill: {
        id: bill.id,
        name: bill.name,
        status: bill.status,
        userId: bill.userId,
      },
      payment: payment ? {
        id: payment.id,
        billId: payment.billId,
        paymentDate: payment.paymentDate,
      } : null,
      message: 'Bill marked as paid for testing' 
    };
  }
}

export default new AdminPaymentService();
