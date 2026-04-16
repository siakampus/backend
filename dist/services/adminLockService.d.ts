interface CurrentUser {
    role: string;
    id?: number;
}
interface LockResult {
    success: boolean;
    message: string;
    lockedCount: number;
    requestedIds: number[];
}
declare class AdminLockService {
    lockRegistrations(ids: number[], currentUser: CurrentUser): Promise<LockResult>;
}
declare const _default: AdminLockService;
export default _default;
//# sourceMappingURL=adminLockService.d.ts.map