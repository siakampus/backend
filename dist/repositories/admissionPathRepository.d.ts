interface AdmissionPath {
    id: number;
    name: string;
    description: string | null;
    startDate: Date;
    endDate: Date;
    status?: string;
}
interface UserAdmissionHistory {
    id: number;
    userId: number;
    admissionPathId: number;
    admissionPath: {
        id: number;
        name: string;
        description?: string | null;
    };
    registrationId?: number | null;
}
interface AdmissionPathData {
    id: number;
    name: string;
    description: string | null;
    status: string;
    startDate: Date;
    endDate: Date;
}
interface CreateUserAdmissionHistoryData {
    admissionPathId: number;
    userId: number;
    registrationId?: number;
    admissionDate: Date;
}
declare class AdmissionPathRepository {
    findActiveAdmissionPaths(): Promise<AdmissionPath[]>;
    findAdmissionPathById(id: number): Promise<AdmissionPathData | null>;
    findUserAdmissionHistory(userId: number): Promise<UserAdmissionHistory | null>;
    createUserAdmissionHistory(data: CreateUserAdmissionHistoryData): Promise<UserAdmissionHistory>;
    findAllAdmissionPaths(skip: number, take: number): Promise<{
        paths: AdmissionPathData[];
        total: number;
    }>;
}
declare const _default: AdmissionPathRepository;
export default _default;
//# sourceMappingURL=admissionPathRepository.d.ts.map