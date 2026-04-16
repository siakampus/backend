interface EmailSendResult {
    success: boolean;
    messageId: string;
    previewUrl?: string | null;
}
export declare function sendVerificationEmail(email: string, verificationCode: string): Promise<EmailSendResult>;
export declare function testEmailConnection(): Promise<boolean>;
export declare function isValidEmail(email: string): boolean;
export {};
//# sourceMappingURL=emailService.d.ts.map