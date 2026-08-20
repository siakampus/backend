/**
 * BetterAuth instance for SIA Kampus backend.
 *
 * Plugins used:
 *  - bearer()  → accepts  Authorization: Bearer <session-token>  on every route
 *  - jwt()     → issues signed JWTs via GET /api/auth/token
 *                and exposes public keys at GET /api/auth/jwks
 *
 * Authentication middleware (src/middleware/auth.ts) calls
 * auth.api.getSession() which works transparently with both
 * session tokens and JWTs — no custom JWT code needed.
 *
 * Sidecar strategy: BetterAuth manages auth_users / auth_sessions /
 * auth_accounts / auth_verifications / jwks tables with string IDs.
 * After verification the middleware bridges to the business `users`
 * table by email so req.user.id is always an Int for existing controllers.
 */
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { bearer, jwt } from 'better-auth/plugins';
import prisma from '../utils/prisma.js';
import { BillName } from '../enums/BillName.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';
import { getAllowedCorsOrigins, ALLOWED_ORIGIN_PATTERNS } from '../utils/cors.js';
import authService from '../services/authService.js';
import { sendForgotPasswordEmail } from '../services/emailService.js';

// Let TypeScript infer the full auth type — explicit ReturnType annotation
// causes a mismatch when plugins extend the API shape (better-auth v1.6+).
export const auth = betterAuth({
  // -------------------------------------------------------------------
  // Database — Prisma adapter (uses AuthUser, AuthSession, etc. models)
  // -------------------------------------------------------------------
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',

  // Cross-origin cookie settings for Vercel frontend <-> ugnapi.online backend
  advanced: {
    defaultCookieAttributes: {
      sameSite: 'none',   // Required for cross-origin
      secure: true,       // Required when sameSite=none
      httpOnly: true,
      path: '/',
    },
  },

  trustedOrigins: (request) => {
    const origin = request?.headers?.get('origin') ?? '';
    
    // In development, allow all origins (supports forwarded ports, tunnels, etc.)
    if (process.env.NODE_ENV !== 'production') {
      return origin ? [origin] : [];
    }
    
    const allowed = getAllowedCorsOrigins();
    if (allowed.includes(origin) || ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
      return [origin];
    }
    return [];
  },

  // -------------------------------------------------------------------
  // Email + password authentication
  // -------------------------------------------------------------------
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    autoSignIn: true,

    // ── Forgot-password flow ──────────────────────────────────────────
    // BetterAuth generates a token and builds a URL; we just send it.
    sendResetPassword: async ({ user, url }, _request) => {
      // Fire-and-forget to avoid timing attacks
      void sendForgotPasswordEmail(user.email, url);
    },
    resetPasswordTokenExpiresIn: 3600, // 1 hour
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: async ({ user }) => {
      console.log(`[BetterAuth] Password reset completed for ${user.email}`);
    },
  },

  // -------------------------------------------------------------------
  // Plugins
  // -------------------------------------------------------------------
  plugins: [
    // Accept BetterAuth session tokens as Bearer tokens on API routes
    bearer(),

    // Issue signed JWTs — frontend calls GET /api/auth/token after sign-in
    // to get a JWT it can store and send as Authorization: Bearer <jwt>
    jwt({
      jwt: {
        // Embed only what controllers need; keeps tokens small
        definePayload: ({ user }) => ({
          id: user.id, // AuthUser string id
          email: user.email,
          role: (user as any).role ?? 'guest',
        }),
        expirationTime: '24h', // same lifetime as the old custom JWT
      },
    }),
  ],

  // -------------------------------------------------------------------
  // Extend AuthUser with a `role` field so it travels in the session/JWT
  // -------------------------------------------------------------------
  user: {
    modelName: 'authUser',
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'guest',
        required: false,
        input: true,
      },
    },
  },

  session: {
    modelName: 'authSession',
  },

  account: {
    modelName: 'authAccount',
  },

  verification: {
    modelName: 'authVerification',
  },

  // -------------------------------------------------------------------
  // Post-signup hook: mirror the new AuthUser into the business tables
  // -------------------------------------------------------------------
  databaseHooks: {
    user: {
      create: {
        before: async (authUser) => {
          // Verify that the email was validated via OTP before allowing signup
          // This throws an error if not verified, aborting the signup.
          await authService.ensureEmailVerified(authUser.email);
          return { data: authUser };
        },
        after: async (authUser) => {
          try {
            const existing = await prisma.user.findUnique({
              where: { email: authUser.email },
            });
            if (existing) return; // legacy account already exists

            const role = (authUser as any).role ?? 'guest';

            const businessUser = await prisma.user.create({
              data: {
                email: authUser.email,
                password: '', // credentials live in auth_accounts
                role,
                recordStatus: 'active',
              },
            });

            const registration = await prisma.registration.create({
              data: {
                userId: businessUser.id,
                status: 'pending',
                isLocked: false,
              },
            });

            // Create the registration data record so personal data
            // endpoints work immediately after sign-up
            await prisma.registrationData.create({
              data: {
                userId: businessUser.id,
                registrationId: registration.id,
                fullName: authUser.name || 'N/A',
                recordStatus: 'active',
                createdBy: businessUser.id,
                updatedBy: businessUser.id,
              },
            });

            if (role === 'guest') {
              await prisma.bill.create({
                data: {
                  name: BillName.REGISTRATION_PAYMENT,
                  status: PaymentStatus.UNPAID,
                  userId: businessUser.id,
                  createdBy: businessUser.id,
                  updatedBy: businessUser.id,
                  recordStatus: 'active',
                },
              });
            }

            console.log(
              `[BetterAuth] Created business user ${businessUser.id} (${authUser.email})`,
            );
          } catch (err) {
            console.error('[BetterAuth] post-signup hook failed:', err);
          }
        },
      },
    },
  },
});

export type BetterAuthSession = typeof auth.$Infer.Session & {
  user: (typeof auth.$Infer.Session)['user'] & { role: string };
};
