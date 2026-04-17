interface Bill {
    id: number;
    name: string;
    userId: number;
    status: string;
    payments: Array<{
        id: number;
        createdAt: Date;
        paymentDate: Date;
        paymentProofFileId: number | null;
    }>;
}
interface UserAdmissionPath {
    id: number;
    userId: number;
    admissionPathId: number;
    admissionPath: {
        id: number;
        name: string;
    };
}
interface Payment {
    id: number;
    billId: number;
    paymentProofFilePath: string;
    paymentProofFileId: number | null;
    paymentDate: Date;
    createdBy: number;
    updatedBy: number;
    recordStatus: string;
    bill: Bill;
}
interface CreatePaymentData {
    billId: number;
    paymentProofFilePath: string;
    paymentProofFileId?: number;
    paymentDate: Date;
    createdBy: number;
    updatedBy: number;
    recordStatus: string;
}
interface AllPaymentsFilters {
    billName?: string;
    status?: string;
}
declare class PaymentRepository {
    findBillByNameAndUserId(billName: string, userId: number): Promise<Bill | null>;
    findBillByAdmissionPathAndUser(billName: string, userId: number): Promise<Bill | null>;
    validateUserAdmissionPath(userId: number, admissionPathId: number): Promise<UserAdmissionPath | null>;
    createPayment(data: CreatePaymentData): Promise<Payment>;
    updateBillStatus(billId: number, status: string): Promise<any>;
    findAllPayments(filters?: AllPaymentsFilters): Promise<any[]>;
    findPaymentById(paymentId: number): Promise<any>;
    updatePaymentStatus(paymentId: number, adminId: number): Promise<any>;
}
declare const _default: PaymentRepository;
export default _default;
//# sourceMappingURL=paymentRepository.d.ts.map