import paymentRepository from '../repositories/paymentRepository.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';

class PaymentService {
  async uploadPaymentProof(billName, userId, fileMetadata) {
    const bill = await paymentRepository.findBillByNameAndUserId(billName, userId);

    if (!bill) {
      const error = new Error('Bill not found or does not belong to user');
      error.statusCode = 404;
      throw error;
    }

    if (bill.status === PaymentStatus.VERIFIED) {
      const error = new Error('Bill is already verified');
      error.statusCode = 400;
      throw error;
    }

    const payment = await paymentRepository.createPayment({
      billId: bill.id,
      paymentProofFilePath: fileMetadata.path,
      paymentProofFileId: fileMetadata.id,
      paymentDate: new Date(),
      createdBy: userId,
      updatedBy: userId,
      recordStatus: 'active',
    });

    await paymentRepository.updateBillStatus(bill.id, PaymentStatus.PENDING_VERIFICATION);

    return {
      payment,
      fileId: fileMetadata.id,
    };
  }

  async getPaymentStatus(billName, userId) {
    const bill = await paymentRepository.findBillByNameAndUserId(billName, userId);

    if (!bill) {
      const error = new Error('Bill not found or does not belong to user');
      error.statusCode = 404;
      throw error;
    }

    const latestPayment = bill.payments[0] || null;

    return {
      billId: bill.id,
      name: bill.name,
      status: bill.status,
      latestPayment: latestPayment ? {
        id: latestPayment.id,
        paymentDate: latestPayment.paymentDate,
        fileId: latestPayment.paymentProofFileId,
      } : null,
    };
  }
}

export default new PaymentService();
