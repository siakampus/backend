interface UpdateData {
    [key: string]: any;
}
export declare class UserDataService {
    private prisma;
    constructor(prismaClient?: any);
    fetchUserRegistrationData(userId: number): Promise<any>;
    fetchPersonalData(userId: number): Promise<any>;
    fetchContactData(userId: number): Promise<any>;
    fetchDocumentData(userId: number): Promise<any>;
    updatePersonalData(userId: number, data: UpdateData): Promise<any>;
    updateContactData(userId: number, data: UpdateData): Promise<any>;
    updateDocumentData(userId: number, data: UpdateData): Promise<any>;
}
declare const _default: UserDataService;
export default _default;
//# sourceMappingURL=userDataService.d.ts.map