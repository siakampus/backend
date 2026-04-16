interface ValidationResult {
    success: boolean;
    message: string;
    validated: Array<{
        id: number | string;
        status: string;
    }>;
    failed?: Array<{
        id: number | string;
        reason: string;
    }>;
}
declare class ValidationMapper {
    toValidationResultDTO(validated: Array<{
        id: number | string;
    }>, failed?: Array<{
        id: number | string;
        reason: string;
    }>): ValidationResult;
    toValidationErrorDTO(message: string, ids: Array<number | string>, reason: string): ValidationResult;
}
declare const _default: ValidationMapper;
export default _default;
//# sourceMappingURL=validationMapper.d.ts.map