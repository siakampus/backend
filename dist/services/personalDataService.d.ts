interface RegistrationDataRecord {
    id: number;
    userId: number;
    nik: string | null;
    fullName: string;
    lastDiplomaName: string | null;
    birthPlace: string | null;
    dateOfBirth: Date | null;
    gender: string | null;
    motherName: string | null;
    nationality: string | null;
    addressOrigin: string | null;
    countryOrigin: string | null;
    filesSchemaId: string | null;
    phoneNumber: string | null;
    whatsappNumber: string | null;
    telegramNumber: string | null;
    telegramUsername: string | null;
    lineNumber: string | null;
    lineId: string | null;
}
interface UserRecord {
    id: number;
    email: string;
    role: string;
}
interface RegistrationFetchResult {
    registrationData: RegistrationDataRecord;
    user: UserRecord;
}
interface UpdateData {
    [key: string]: any;
}
export declare class PersonalDataService {
    private prisma;
    constructor(prismaClient?: any);
    fetchUserRegistrationData(userId: number): Promise<RegistrationFetchResult | null>;
    fetchPersonalData(userId: number): Promise<any>;
    fetchContactData(userId: number): Promise<any>;
    fetchDocumentData(userId: number): Promise<any>;
    updatePersonalData(userId: number, data: UpdateData): Promise<any>;
    updateContactData(userId: number, data: UpdateData): Promise<any>;
    updateDocumentData(userId: number, data: UpdateData): Promise<any>;
    lockPersonalData(userId: number): Promise<any>;
    getPersonalDataLockStatus(userId: number): Promise<boolean | null>;
}
declare const _default: PersonalDataService;
export default _default;
//# sourceMappingURL=personalDataService.d.ts.map