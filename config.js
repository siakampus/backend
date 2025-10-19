import express from 'express';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from './generated/prisma/index.js';
import { sendVerificationEmail } from './src/services/emailService.js';
import swaggerJsDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const prisma = new PrismaClient();

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        try {
          console.log(`BetterAuth EmailOTP: Sending ${type} OTP to ${email}`);

          if (type === 'sign-in') {
            console.log(`Sign-in OTP: ${otp} for ${email}`);
            const result = await sendVerificationEmail(email, otp);
            return result.success;
          } else if (type === 'email-verification') {
            console.log(`Email verification OTP: ${otp} for ${email}`);

            // Store OTP in pending registration for compatibility
            await prisma.pendingRegistration.upsert({
              where: { email },
              update: {
                verificationCode: otp,
                codeExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
                isVerified: false,
              },
              create: {
                email,
                verificationCode: otp,
                codeExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
                isVerified: false,
              },
            });

            const result = await sendVerificationEmail(email, otp);
            return result.success;
          } else {
            console.log(`Password reset OTP: ${otp} for ${email}`);
            const result = await sendVerificationEmail(email, otp);
            return result.success;
          }
        } catch (error) {
          console.error('BetterAuth EmailOTP sending failed:', error);
          return false;
        }
      },
    }),
  ],
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60 * 24 * 7, // 7 days
    },
  },
  rateLimit: {
    window: 60, // 1 minute
    max: 100, // 100 requests per minute
  },
});

// Helper function to validate university email domains
export function isUniversityEmail(email) {
  const universityDomains = [
    '.edu',
    '.ac.',
    'university.edu',
    'college.edu',
    '.edu.au',
    '.edu.sg',
    '.edu.my',
    '.ac.id',
    '.ac.uk',
    'univ.',
    'university.',
    'college.',
  ];

  const emailLower = email.toLowerCase();
  return universityDomains.some(
    (domain) => emailLower.includes(domain) || emailLower.endsWith(domain)
  );
}

export const { signIn, signUp, signOut, auth: authHandler } = auth;

// config.js
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'BetterAuth API',
      version: '1.0.0',
      description: 'Authentication API with BetterAuth and Swagger',
    },
    servers: [
      {
        url: process.env.API_BASE_URL || '/api',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./routes/*.js', './controllers/*.js'], // adjust if paths differ
};

const swaggerSpec = swaggerJsDoc(swaggerOptions);

function setupSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

export { setupSwagger };
