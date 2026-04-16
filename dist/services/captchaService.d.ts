interface CaptchaVerifyResponse {
    success: boolean;
}
export declare class CaptchaService {
    private secretKey;
    constructor(secretKey?: string);
    verifyToken(token: string): Promise<CaptchaVerifyResponse>;
}
declare const _default: CaptchaService;
export default _default;
//# sourceMappingURL=captchaService.d.ts.map