import nodemailer from 'nodemailer';

// Email configuration using environment variables
// Required environment variables:
// - EMAIL_USER: SMTP username for authentication
// - EMAIL_PASS: SMTP password for authentication
// - FROM_EMAIL: Email address to use in 'from' field
// - SMTP_HOST: SMTP server hostname (production only)
// - SMTP_PORT: SMTP server port (production only)
// - NODE_ENV: Environment (development/production)

// Email configuration using environment variables
const createTransporter = async () => {
  // Check if SMTP credentials are provided
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    // Production/configured SMTP
    const config = {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    };

    console.log(`Using configured SMTP: ${config.host}:${config.port}`);
    return nodemailer.createTransporter(config);
  }

  // Fallback to legacy EMAIL_ variables for backward compatibility
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    const config = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    };

    console.log(`Using legacy email config: ${config.host}:${config.port}`);
    return nodemailer.createTransporter(config);
  }

  // Development: Use Ethereal Email for testing
  console.log('No SMTP credentials found, using Ethereal test email');
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransporter({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

// Send verification email
export async function sendVerificationEmail(email, verificationCode) {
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
          ? nodemailer.getTestMessageUrl(info)
          : null,
    };
  } catch (error) {
    console.error('Email sending failed:', error);
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
    });
    throw new Error('Failed to send verification email');
  }
}

// Test email connection
export async function testEmailConnection() {
  try {
    const transporter = await createTransporter();
    await transporter.verify();
    console.log('SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('SMTP connection failed:', error);
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode,
    });
    return false;
  }
}

// Email validation
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
