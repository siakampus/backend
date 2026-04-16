declare const REGISTRATION_DATA_FIELDS: Set<string>;
declare function validateDynamicFields(payload: any, allowedFields?: Set<string>): boolean;
declare class RegistrationFieldValidator {
    getValidFieldsForSection(sectionId: number): Promise<Set<string>>;
    getValidFieldsForSubsection(subsectionId: number): Promise<Set<string>>;
    validateFieldExists(fieldName: string): void;
    validateFieldsForSection(sectionId: number, fields: any): Promise<void>;
    validateFieldsForSubsection(subsectionId: number, fields: any): Promise<void>;
    validateRequiredFields(sectionId: number, subsectionId: number | null, payload: any): Promise<boolean>;
}
declare const validator: RegistrationFieldValidator;
export default validator;
export { validateDynamicFields, REGISTRATION_DATA_FIELDS };
//# sourceMappingURL=registrationFieldValidator.d.ts.map