interface FieldUpdate {
    id: number;
    isRequired?: boolean;
    isVisible?: boolean;
}
interface MultiUpdatePayload {
    sections?: Array<{
        id: number;
        isVisible?: boolean;
    }>;
    subsections?: Array<{
        id: number;
        isVisible?: boolean;
    }>;
    fields?: Array<{
        id: number;
        isVisible?: boolean;
    }>;
    cascade?: boolean;
}
declare class AdminRegistrationConfigService {
    getFullConfig(): Promise<any>;
    updateFieldVisibility(fieldId: number, isVisible: boolean): Promise<any>;
    bulkUpdateFieldRequired(fields: FieldUpdate[]): Promise<any>;
    updateSubsectionVisibility(subsectionId: number, isVisible: boolean, cascade?: boolean): Promise<any>;
    updateSectionVisibility(sectionId: number, isVisible: boolean, cascade?: boolean): Promise<any>;
    multiUpdateVisibility(payload: MultiUpdatePayload): Promise<any>;
}
declare const _default: AdminRegistrationConfigService;
export default _default;
//# sourceMappingURL=adminRegistrationConfigService.d.ts.map