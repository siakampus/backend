import nodemailer from 'nodemailer';

interface EmailSendResult {
  success: boolean;
  messageId: string;
  previewUrl?: string | null;
}

const createTransporter = async (): Promise<nodemailer.Transporter> => {
  // Check if SMTP credentials are provided
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    // Production/configured SMTP
    const config = {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    };

    console.log(`Using configured SMTP: ${config.host}:${config.port}`);
    return nodemailer.createTransport(config);
  }

  // Fallback to legacy EMAIL_ variables for backward compatibility
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    const config = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    };

    console.log(`Using legacy email config: ${config.host}:${config.port}`);
    return nodemailer.createTransport(config);
  }

  // Development: Use Ethereal Email for testing
  console.log('No SMTP credentials found, using Ethereal test email');
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

export async function sendVerificationEmail(
  email: string,
  verificationCode: string,
): Promise<EmailSendResult> {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: 'Email Verification - SIA Backend',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Email Verification</h2>
          <p>Thank you for registering with SIA Backend!</p>
          <p>Your verification code is:</p>
          <div style="background-color: #f8f9fa; border: 2px solid #007bff; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #007bff; font-size: 32px; margin: 0; letter-spacing: 5px;">${verificationCode}</h1>
          </div>
          <p>This code will expire in <strong>15 minutes</strong>.</p>
          <p>Enter this code to complete your registration and set up your password and profile information.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #666; font-size: 14px;">
            If you didn't request this verification code, please ignore this email.
          </p>
        </div>
      `,
      text: `
        Email Verification - SIA Backend
        
        Thank you for registering with SIA Backend!
        
        Your verification code is: ${verificationCode}
        
        This code will expire in 15 minutes.
        
        Enter this code to complete your registration and set up your password and profile information.
        
        If you didn't request this verification code, please ignore this email.
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    if (process.env.NODE_ENV === 'development') {
      console.log('Email sent successfully!');
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl:
        process.env.NODE_ENV === 'development'
          ? nodemailer.getTestMessageUrl(info) || null
          : null,
    };
  } catch (error) {
    console.error('Email sending failed:', error);
    console.error('Error details:', {
      code: (error as any).code,
      command: (error as any).command,
      response: (error as any).response,
      responseCode: (error as any).responseCode,
    });
    throw new Error('Failed to send verification email');
  }
}

export async function sendLecturerWelcomeEmail(
  email: string,
  fullName: string,
  tempPassword: string,
): Promise<EmailSendResult> {
  try {
    const transporter = await createTransporter();
    const loginUrl = process.env.FRONTEND_URL ?? process.env.API_BASE_URL ?? 'http://localhost:3000';

    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: 'Akun Dosen SIA Kampus — Selamat Datang',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Selamat Datang di SIA Kampus</h2>
          <p>Halo <strong>${fullName}</strong>,</p>
          <p>Akun dosen Anda telah dibuat oleh administrator. Berikut adalah informasi masuk Anda:</p>
          <div style="background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Email:</strong> ${email}</p>
            <p style="margin: 4px 0;"><strong>Kata Sandi Sementara:</strong> <code style="background:#e9ecef;padding:2px 6px;border-radius:4px;">${tempPassword}</code></p>
          </div>
          <p>Silakan masuk di <a href="${loginUrl}">${loginUrl}</a> dan segera ubah kata sandi Anda setelah login pertama.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #666; font-size: 14px;">
            Jika Anda tidak merasa mendaftar, abaikan email ini atau hubungi administrator.
          </p>
        </div>
      `,
      text: `Selamat Datang di SIA Kampus\n\nHalo ${fullName},\n\nAkun dosen Anda telah dibuat.\n\nEmail: ${email}\nKata Sandi Sementara: ${tempPassword}\n\nSilakan masuk di ${loginUrl} dan segera ubah kata sandi Anda.`,
    };

    const info = await transporter.sendMail(mailOptions);

    if (process.env.NODE_ENV === 'development') {
      console.log('[Email] Lecturer welcome sent!');
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl:
        process.env.NODE_ENV === 'development'
          ? nodemailer.getTestMessageUrl(info) || null
          : null,
    };
  } catch (error) {
    console.error('[Email] Lecturer welcome email failed:', error);
    throw new Error('Failed to send lecturer welcome email');
  }
}

export async function sendPasswordResetEmail(
  email: string,
  fullName: string,
  tempPassword: string,
): Promise<EmailSendResult> {
  try {
    const transporter = await createTransporter();
    const loginUrl = process.env.FRONTEND_URL ?? process.env.API_BASE_URL ?? 'http://localhost:3000';

    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: 'Reset Kata Sandi — SIA Kampus',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Reset Kata Sandi</h2>
          <p>Halo <strong>${fullName}</strong>,</p>
          <p>Administrator telah mereset kata sandi akun Anda. Gunakan kata sandi sementara di bawah ini untuk masuk:</p>
          <div style="background-color: #fff3cd; border: 1px solid #ffc107; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Email:</strong> ${email}</p>
            <p style="margin: 4px 0;"><strong>Kata Sandi Sementara:</strong> <code style="background:#e9ecef;padding:2px 6px;border-radius:4px;">${tempPassword}</code></p>
          </div>
          <p>Silakan masuk di <a href="${loginUrl}">${loginUrl}</a> dan segera ubah kata sandi Anda.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #666; font-size: 14px;">
            Jika Anda tidak meminta reset kata sandi, segera hubungi administrator.
          </p>
        </div>
      `,
      text: `Reset Kata Sandi SIA Kampus\n\nHalo ${fullName},\n\nKata sandi Anda telah direset.\nEmail: ${email}\nKata Sandi Sementara: ${tempPassword}\n\nSilakan masuk di ${loginUrl}.`,
    };

    const info = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,
      previewUrl:
        process.env.NODE_ENV === 'development'
          ? nodemailer.getTestMessageUrl(info) || null
          : null,
    };
  } catch (error) {
    console.error('[Email] Password reset email failed:', error);
    throw new Error('Failed to send password reset email');
  }
}

/**
 * Send a forgot-password email containing a reset link.
 * Used by BetterAuth's `sendResetPassword` hook.
 */
export async function sendForgotPasswordEmail(
  email: string,
  resetUrl: string,
): Promise<EmailSendResult> {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: 'Reset Kata Sandi — SIA Kampus',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a56db;">Reset Kata Sandi</h2>
          <p>Anda menerima email ini karena ada permintaan untuk mereset kata sandi akun Anda.</p>
          <p>Klik tombol di bawah ini untuk membuat kata sandi baru:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}"
               style="background-color: #1a56db; color: #ffffff; padding: 14px 32px;
                      text-decoration: none; border-radius: 8px; font-size: 16px;
                      display: inline-block;">
              Reset Kata Sandi
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">Atau salin dan tempel tautan berikut di browser Anda:</p>
          <p style="word-break: break-all; color: #1a56db; font-size: 14px;">${resetUrl}</p>
          <p>Tautan ini berlaku selama <strong>1 jam</strong>. Jika Anda tidak meminta reset kata sandi, abaikan email ini.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="color: #999; font-size: 12px;">Email ini dikirim secara otomatis oleh SIA Kampus. Jangan membalas email ini.</p>
        </div>
      `,
      text: `Reset Kata Sandi SIA Kampus\n\nAnda menerima email ini karena ada permintaan untuk mereset kata sandi.\n\nKlik tautan berikut untuk membuat kata sandi baru:\n${resetUrl}\n\nTautan berlaku selama 1 jam. Jika Anda tidak meminta reset kata sandi, abaikan email ini.`,
    };

    const info = await transporter.sendMail(mailOptions);

    if (process.env.NODE_ENV === 'development') {
      console.log('[Email] Forgot-password email sent!');
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl:
        process.env.NODE_ENV === 'development'
          ? nodemailer.getTestMessageUrl(info) || null
          : null,
    };
  } catch (error) {
    console.error('[Email] Forgot-password email failed:', error);
    throw new Error('Failed to send forgot-password email');
  }
}

/**
 * Send an admission congratulations email when a guest is promoted to student.
 */
export async function sendStudentAdmissionEmail(
  email: string,
): Promise<EmailSendResult> {
  try {
    const transporter = await createTransporter();
    const loginUrl = process.env.FRONTEND_URL ?? process.env.API_BASE_URL ?? 'http://localhost:3000';

    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: 'Selamat! Anda Diterima Sebagai Mahasiswa — Universitas Global Nusantara',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #1a56db, #7c3aed); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px;">🎓 Universitas Global Nusantara</h1>
          </div>
          <div style="padding: 30px; background-color: #ffffff; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
            <h2 style="color: #1a56db; text-align: center;">Selamat! 🎉</h2>
            <p style="font-size: 16px; color: #333; text-align: center; line-height: 1.6;">
              <strong>Selamat anda menjadi mahasiswa Universitas Global Nusantara</strong>
            </p>
            <p style="color: #555; line-height: 1.6;">
              Akun Anda telah diperbarui oleh administrator. Anda sekarang resmi terdaftar sebagai mahasiswa dan dapat mengakses seluruh fitur akademik di sistem informasi kami.
            </p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${loginUrl}"
                 style="background-color: #1a56db; color: #ffffff; padding: 14px 32px;
                        text-decoration: none; border-radius: 8px; font-size: 16px;
                        display: inline-block;">
                Masuk ke SIA Kampus
              </a>
            </div>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">
              Email ini dikirim secara otomatis oleh SIA Kampus. Jangan membalas email ini.
            </p>
          </div>
        </div>
      `,
      text: `Selamat anda menjadi mahasiswa Universitas Global Nusantara\n\nAkun Anda telah diperbarui oleh administrator. Anda sekarang resmi terdaftar sebagai mahasiswa.\n\nSilakan masuk di ${loginUrl} untuk mengakses sistem informasi akademik.`,
    };

    const info = await transporter.sendMail(mailOptions);

    if (process.env.NODE_ENV === 'development') {
      console.log('[Email] Student admission email sent!');
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl:
        process.env.NODE_ENV === 'development'
          ? nodemailer.getTestMessageUrl(info) || null
          : null,
    };
  } catch (error) {
    console.error('[Email] Student admission email failed:', error);
    throw new Error('Failed to send student admission email');
  }
}

export async function testEmailConnection(): Promise<boolean> {
  try {
    const transporter = await createTransporter();
    await transporter.verify();
    console.log('SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('SMTP connection failed:', error);
    console.error('Error details:', {
      code: (error as any).code,
      command: (error as any).command,
      response: (error as any).response,
      responseCode: (error as any).responseCode,
    });
    return false;
  }
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
