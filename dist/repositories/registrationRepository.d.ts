interface RegistrationFilters {
    status?: string;
    programChoice1Faculty?: string;
}
interface FindRegistrationsOptions {
    skip: number;
    take: number;
    filters: RegistrationFilters;
}
interface RegistrationDataSelect {
    fullName: string;
    nik: string | null;
    dateOfBirth: Date | null;
    gender: string | null;
    programChoice1Faculty: string | null;
    programChoice1Major: string | null;
    feedback: string | null;
    createdAt: Date;
}
interface Registration {
    id: number;
    isLocked: boolean;
    status: string;
    registrationData?: RegistrationDataSelect[];
}
interface RegistrationResult {
    id: number;
    status: string;
    isLocked: boolean;
}
declare class RegistrationRepository {
    findRegistrations({ skip, take, filters, }: FindRegistrationsOptions): Promise<Registration[]>;
    countRegistrations({ filters, }: {
        filters: RegistrationFilters;
    }): Promise<number>;
    findRegistrationById(registrationId: number): Promise<any>;
    findRegistrationsByIds(ids: number[]): Promise<RegistrationResult[]>;
    findLatestRegistrationDataById(registrationId: number): Promise<any>;
    updateRegistrationDataFeedback(id: number, feedback: string, feedbackBy: number): Promise<any>;
    findRegistrationForResult(registrationId: number): Promise<RegistrationResult | null>;
    updateRegistrationStatus(registrationId: number, status: string): Promise<any>;
    lockRegistrations(ids: number[]): Promise<number>;
    findRegistrationByUserId(userId: number): Promise<any>;
    unlockRegistration(userId: number): Promise<any>;
    unlockPersonalData(userId: number): Promise<any>;
}
declare const _default: RegistrationRepository;
export default _default;
//# sourceMappingURL=registrationRepository.d.ts.map