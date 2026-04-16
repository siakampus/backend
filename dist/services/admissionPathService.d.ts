interface SelectResult {
    message: string;
    admissionPathId: number;
    name: string;
    registrationId: number;
}
interface SelectedPath {
    admissionPathId: number;
    name: string;
    description: string;
}
interface AllPathsResponse {
    data: any[];
    pagination: {
        skip: number;
        take: number;
        total: number;
    };
}
declare class AdmissionPathService {
    getActiveAdmissionPaths(): Promise<any[]>;
    selectAdmissionPath(userId: number, admissionPathId: number): Promise<SelectResult>;
    getSelectedAdmissionPath(userId: number): Promise<SelectedPath>;
    getAllAdmissionPaths(skip: number, take: number): Promise<AllPathsResponse>;
}
declare const _default: AdmissionPathService;
export default _default;
//# sourceMappingURL=admissionPathService.d.ts.map