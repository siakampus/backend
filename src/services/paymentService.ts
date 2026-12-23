import paymentRepository from '../repositories/paymentRepository.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';

interface FileMetadata {
  path: string;
  id: number;
}

interface UploadPaymentResult {
  payment: any;
  fileId: number;
}

interface PaymentStatusResponse {
  billName: string;
  status: string;
  payment: any | null;
}

class PaymentService {
  async uploadPaymentProof(
    billName: string,
    userId: number,
    fileMetadata: FileMetadata,
  ): Promise<UploadPaymentResult> {
    const bill = await paymentRepository.findBillByNameAndUserId(
      billName,
      userId,
    );

    if (!bill) {
      const error = new Error('Bill not found or does not belong to user');
      (error as any).statusCode = 404;
      throw error;
    }

    if (bill.status === PaymentStatus.VERIFIED) {
      const error = new Error('Bill is already verified');
      (error as any).statusCode = 400;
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

    await paymentRepository.updateBillStatus(
      bill.id,
      PaymentStatus.PENDING_VERIFICATION,
    );

    return {
      payment,
      fileId: fileMetadata.id,
    };
  }

  async getPaymentStatusByAdmissionPath(
    billName: string,
    userId: number,
    admissionPathId: number,
  ): Promise<PaymentStatusResponse> {
    const admissionHistory = await paymentRepository.validateUserAdmissionPath(
      userId,
      admissionPathId,
    );

    if (!admissionHistory) {
      const error = new Error('Admission path does not belong to user');
      (error as any).statusCode = 403;
      throw error;
    }

    const bill = await paymentRepository.findBillByAdmissionPathAndUser(
      billName,
      userId,
    );

    if (!bill) {
      return {
        billName: billName,
        status: PaymentStatus.UNPAID,
        payment: null,
      };
    }

    const latestPayment = bill.payments[0] || null;

    // Build a browser-accessible URL from the stored file path.
    // paymentProofFilePath is an absolute or relative disk path like
    // "uploads/payments/file-123456.jpg" or "D:\...\uploads\payments\file.jpg".
    // We normalise it to a relative URL such as "/uploads/payments/file-123456.jpg".
    let fileUrl: string | null = null;
    if (latestPayment?.paymentProofFilePath) {
      const raw = (latestPayment as any).paymentProofFilePath as string;
      const uploadsIdx = raw.replace(/\\/g, '/').indexOf('uploads/');
      const relativePath = uploadsIdx !== -1
        ? '/' + raw.replace(/\\/g, '/').substring(uploadsIdx)
        : '/' + raw.replace(/\\/g, '/');
      const baseUrl = process.env.PUBLIC_URL || process.env.BASE_URL || '';
      fileUrl = baseUrl + relativePath;
    }

    return {
      billName: bill.name,
      status: bill.status,
      payment: latestPayment
        ? {
            id: latestPayment.id,
            paymentDate: latestPayment.paymentDate,
            fileUrl,
          }
        : null,
    };
  }
}

export default new PaymentService();
