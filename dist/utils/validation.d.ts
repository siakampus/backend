export declare class ValidationError extends Error {
    constructor(message: string);
}
export declare class UnauthorizedError extends Error {
    constructor(message: string);
}
export declare class ConflictError extends Error {
    constructor(message: string);
}
export declare const validateEmail: (email: string) => boolean;
export declare const validatePassword: (password: string) => boolean;
export declare const validateRequiredField: (value: any, fieldName: string) => void;
export declare const validatePasswordMatch: (password: string, confirmPassword: string) => void;
export declare const validateToken: (token: string) => void;
export declare const validateGuestRegistrationInput: (data: any) => void;
export declare const validateRegistrationInput: (data: any) => void;
//# sourceMappingURL=validation.d.ts.map