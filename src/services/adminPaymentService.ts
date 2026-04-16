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
}

export default new AdminPaymentService();
