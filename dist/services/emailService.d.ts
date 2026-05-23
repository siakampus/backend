interface EmailSendResult {
    success: boolean;
    messageId: string;
    previewUrl?: string | null;
}
export declare function sendVerificationEmail(email: string, verificationCode: string): Promise<EmailSendResult>;
export declare function sendLecturerWelcomeEmail(email: string, fullName: string, tempPassword: string): Promise<EmailSendResult>;
export declare function sendPasswordResetEmail(email: string, fullName: string, tempPassword: string): Promise<EmailSendResult>;
/**
 * Send a forgot-password email containing a reset link.
 * Used by BetterAuth's `sendResetPassword` hook.
 */
export declare function sendForgotPasswordEmail(email: string, resetUrl: string): Promise<EmailSendResult>;
export declare function testEmailConnection(): Promise<boolean>;
export declare function isValidEmail(email: string): boolean;
export {};
//# sourceMappingURL=emailService.d.ts.map