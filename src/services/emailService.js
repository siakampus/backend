import nodemailer from 'nodemailer';

// Email configuration using environment variables
// Required environment variables:
// - EMAIL_USER: SMTP username for authentication
// - EMAIL_PASS: SMTP password for authentication
// - FROM_EMAIL: Email address to use in 'from' field
// - SMTP_HOST: SMTP server hostname (production only)
// - SMTP_PORT: SMTP server port (production only)
// - NODE_ENV: Environment (development/production)

// Email configuration
const emailConfig = {
  development: {
    // For development, use Ethereal Email (temporary email testing)
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER || 'ethereal.user@ethereal.email',
      pass: process.env.EMAIL_PASS || 'ethereal.pass',
    },
  },
  production: {
    // For production, configure with real SMTP provider
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  },
};

// Create transporter based on environment
const createTransporter = async () => {
  const config = emailConfig[process.env.NODE_ENV] || emailConfig.development;

  // Use actual credentials from environment variables instead of test accounts
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    config.auth.user = process.env.EMAIL_USER;
    config.auth.pass = process.env.EMAIL_PASS;
    // Use Gmail SMTP for reliability
    config.host = 'smtp.gmail.com';
    config.port = 587;
    config.secure = false;
  }

  return nodemailer.createTransport(config);
};

// Send verification email
export async function sendVerificationEmail(email, verificationCode) {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@sia.com',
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
      console.log('📧 Email sent successfully!');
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
    console.log('✅ SMTP connection verified successfully');
    return true;
  } catch (error) {
    console.error('❌ SMTP connection failed:', error);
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
