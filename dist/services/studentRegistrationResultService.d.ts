interface RegistrationResult {
    result: string;
    feedback: string | null;
    feedbackBy: string | null;
    isLocked: boolean;
    isPersonalDataLocked: boolean;
}
declare class StudentRegistrationResultService {
    getRegistrationResult(userId: number): Promise<RegistrationResult | null>;
}
declare const _default: StudentRegistrationResultService;
export default _default;
//# sourceMappingURL=studentRegistrationResultService.d.ts.map