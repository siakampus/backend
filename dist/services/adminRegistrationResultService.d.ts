interface CurrentUser {
    role: string;
}
declare class AdminRegistrationResultService {
    updateRegistrationResult(registrationId: number, isAccepted: boolean, currentUser: CurrentUser): Promise<any>;
}
declare const _default: AdminRegistrationResultService;
export default _default;
//# sourceMappingURL=adminRegistrationResultService.d.ts.map