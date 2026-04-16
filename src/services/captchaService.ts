interface CaptchaVerifyResponse {
  success: boolean;
}

export class CaptchaService {
  private secretKey: string | undefined;

  constructor(
    secretKey: string = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '',
  ) {
    this.secretKey = secretKey;
  }

  async verifyToken(token: string): Promise<CaptchaVerifyResponse> {
    if (!this.secretKey) {
      throw new Error('Turnstile secret key not configured');
    }

    if (!token) {
      throw new Error('CAPTCHA token is required');
    }

    if (process.env.IS_TEST_MODE === 'true') {
      return { success: true };
    }

    try {
      const response = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            secret: this.secretKey,
            response: token,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(
          `CAPTCHA verification request failed: ${response.status}`,
        );
      }

      const data = (await response.json()) as CaptchaVerifyResponse;

      if (!data.success) {
        throw new Error('CAPTCHA verification failed');
      }

      return data;
    } catch (error) {
      console.error('CAPTCHA verification error:', (error as Error).message);
      throw new Error('CAPTCHA verification failed');
    }
  }
}

export default new CaptchaService();
