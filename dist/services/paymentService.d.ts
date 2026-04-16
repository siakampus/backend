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
declare class PaymentService {
    uploadPaymentProof(billName: string, userId: number, fileMetadata: FileMetadata): Promise<UploadPaymentResult>;
    getPaymentStatusByAdmissionPath(billName: string, userId: number, admissionPathId: number): Promise<PaymentStatusResponse>;
}
declare const _default: PaymentService;
export default _default;
//# sourceMappingURL=paymentService.d.ts.map