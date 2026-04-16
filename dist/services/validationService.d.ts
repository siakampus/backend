interface FailedItem {
    id: number;
    reason: string;
}
interface ValidationResponse {
    success: boolean;
    message: string;
    validated: Array<{
        id: number;
        status: string;
    }>;
    failed?: FailedItem[];
}
declare class ValidationService {
    validateRegistrations(ids: number | number[]): Promise<ValidationResponse>;
}
declare const _default: ValidationService;
export default _default;
//# sourceMappingURL=validationService.d.ts.map