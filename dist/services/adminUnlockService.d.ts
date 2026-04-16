interface UnlockResult {
    message: string;
    isLocked: boolean;
    isPersonalDataLocked: boolean;
}
declare class AdminUnlockService {
    unlockRegistration(userId: number): Promise<UnlockResult>;
    unlockPersonalData(userId: number): Promise<UnlockResult>;
}
declare const _default: AdminUnlockService;
export default _default;
//# sourceMappingURL=adminUnlockService.d.ts.map