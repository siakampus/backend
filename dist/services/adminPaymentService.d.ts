interface AllPaymentsFilter {
    billName?: string;
    status?: string;
}
declare class AdminPaymentService {
    getAllPayments(filters: AllPaymentsFilter): Promise<any[]>;
    getPaymentById(paymentId: number): Promise<any>;
    confirmPayment(paymentId: number, adminId: number): Promise<any>;
}
declare const _default: AdminPaymentService;
export default _default;
//# sourceMappingURL=adminPaymentService.d.ts.map