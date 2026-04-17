interface Field {
    id: number;
    fieldName: string;
    displayLabel: string;
    isVisible: boolean;
    isRequired: boolean;
}
interface Section {
    id: number;
    name: string;
    isVisible: boolean;
    fields: Field[];
    subsections: Subsection[];
}
interface Subsection {
    id: number;
    sectionId: number;
    name: string;
    isVisible: boolean;
    fields: Field[];
}
interface SubsectionWithSection extends Subsection {
    section: {
        id: number;
        name: string;
    };
}
interface ValidationError {
    field: string;
    message: string;
    location?: string;
}
interface ValidationWarning {
    field: string;
    message: string;
}
interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
}
interface SubsectionValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: ValidationWarning[];
    fieldCount: number;
    requiredFieldCount: number;
}
interface SaveSubsectionResult {
    success: boolean;
    data: any;
    validation: SubsectionValidationResult;
    subsection: {
        id: number;
        name: string;
        sectionName: string;
    };
}
export declare class RegistrationSectionService {
    /**
     * Get all registration sections with their fields and subsections
     */
    getAllSections(): Promise<Section[]>;
    /**
     * Get a specific section by ID
     */
    getSectionById(sectionId: number): Promise<Section>;
    /**
     * Get a specific subsection by section ID and subsection ID
     */
    getSubsectionById(sectionId: number, subsectionId: number): Promise<SubsectionWithSection>;
    /**
     * Get section by name
     */
    getSectionByName(sectionName: string): Promise<Section | null>;
    /**
     * Get subsection by section ID and subsection name
     */
    getSubsectionByName(sectionId: number, subsectionName: string): Promise<SubsectionWithSection>;
    /**
     * Validate section data based on field requirements
     */
    validateSectionData(sectionId: number, fieldsData: any): Promise<ValidationResult>;
    /**
     * Save registration data for a specific subsection
     */
    saveSubsectionData(userId: number, sectionId: number, subsectionId: number, fieldsData: any): Promise<SaveSubsectionResult>;
    /**
     * Save registration data for a specific subsection by ID
     */
    saveSubsectionDataById(userId: number, sectionId: number, subsectionId: number, fieldsData: any): Promise<SaveSubsectionResult>;
    /**
     * Save registration data for a specific subsection by name
     */
    saveSubsectionDataByName(userId: number, sectionId: number, subsectionName: string, fieldsData: any): Promise<SaveSubsectionResult>;
    /**
     * Validate data against subsection field requirements
     */
    validateSubsectionData(subsection: Subsection, fieldsData: any): SubsectionValidationResult;
    /**
     * Save registration data for a specific section
     */
    saveRegistrationData(userId: number, sectionId: number, fieldsData: any): Promise<any>;
    /**
     * Get formatted registration data by categories
     */
    getFormattedRegistrationData(userId: number): Promise<any>;
    private addFieldsToCreateData;
    private addFieldsToUpdateData;
    private isValidEmail;
    private isValidPhoneNumber;
    private isValidNIK;
}
declare const _default: RegistrationSectionService;
export default _default;
//# sourceMappingURL=registrationSectionService.d.ts.map