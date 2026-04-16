interface FindRegistrationsOptions {
    skip: number;
    take: number;
    filters: any;
}
declare class RegistrationService {
    getStudentRegistrations({ skip, take, filters, }: FindRegistrationsOptions): Promise<any>;
    getStudentRegistrationById(registrationId: number): Promise<any>;
}
declare const _default: RegistrationService;
export default _default;
//# sourceMappingURL=registrationService.d.ts.map