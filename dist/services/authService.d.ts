interface UserData {
    email?: string;
    hashedPassword?: string;
    nationality?: string;
    nik?: string;
    fullName?: string;
    academicTitle?: string;
    lastDiplomaName?: string;
    placeOfBirth?: string;
    dateOfBirth?: string;
    gender?: string;
    motherName?: string;
    phoneNumber?: string;
    whatsappNumber?: string;
    telegramNumber?: string;
    telegramUsername?: string;
    lineNumber?: string;
    lineId?: string;
    checkDisclaimer?: boolean;
}
interface CreateUserResult {
    user: {
        id: number;
        email: string;
        role: string;
    };
    registration: {
        id: number;
        status: string;
    };
    registrationData: {
        id: number;
        fullName: string;
    };
}
export declare class AuthService {
    private prisma;
    constructor(prisma?: any);
    isEmailRegistered(email: string): Promise<boolean>;
    requestEmailVerification(email: string): Promise<{
        verificationCode: string;
    }>;
    verifyEmailToken(email: string, token: string): Promise<any>;
    ensureEmailVerified(email: string): Promise<void>;
    hashPassword(password: string): Promise<string>;
    comparePassword(password: string, hashedPassword: string): Promise<boolean>;
    createUser(userData: UserData): Promise<CreateUserResult>;
    authenticateUser(email: string, password: string): Promise<any>;
}
declare const _default: AuthService;
export default _default;
//# sourceMappingURL=authService.d.ts.map