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
    async getPaymentStatusByAdmissionPath(billName, userId, admissionPathId) {
        const admissionHistory = await paymentRepository.validateUserAdmissionPath(userId, admissionPathId);
        if (!admissionHistory) {
            const error = new Error('Admission path does not belong to user');
            error.statusCode = 403;
            throw error;
        }
        const bill = await paymentRepository.findBillByAdmissionPathAndUser(billName, userId);
        if (!bill) {
            return {
                billName: billName,
                status: PaymentStatus.UNPAID,
                payment: null,
            };
        }
        const latestPayment = bill.payments[0] || null;
        return {
            billName: bill.name,
            status: bill.status,
            payment: latestPayment
                ? {
                    id: latestPayment.id,
                    paymentDate: latestPayment.paymentDate,
                    fileUrl: latestPayment.paymentProofFileId
                        ? latestPayment.paymentProofFileId
                        : null,
                }
                : null,
        };
    }
}
export default new PaymentService();
