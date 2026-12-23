/**
 * Application entry point.
 *
 * Responsibilities:
 *  1. Load environment variables
 *  2. Create the Express app and configure CORS
 *  3. Mount the BetterAuth handler (must come before express.json)
 *  4. Mount shared middleware
 *  5. Mount all API routes
 *  6. Mount Swagger UI at /api-docs
 *  7. Start the server (skipped when running tests)
 *
 * Business logic lives in: src/controller/, src/services/, src/repositories/
 * Route definitions live in: src/routes.js
 * Auth config lives in:      src/lib/auth.ts
 * Swagger spec lives in:     src/swagger/spec.ts
 */
import dotenv from 'dotenv';
import path from 'path';
import { createRequire } from 'module';
import swaggerUi from 'swagger-ui-express';
import { PrismaClient } from '../generated/prisma/index.js';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';
import { createCorsOptions } from './utils/cors.js';
import { swaggerSpec } from './swagger/spec.js';
import routes from './routes.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const require = createRequire(import.meta.url);
const express = require('express') as any;
const cors = require('cors') as any;
const { timingSafeEqual } = require('crypto') as typeof import('crypto');

const app = express();
const prisma = new PrismaClient();
const PORT: number = parseInt(process.env.PORT || '3000', 10);
const corsOptions = createCorsOptions();

// ── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors(corsOptions));
app.options('/{*any}', cors(corsOptions));

// ── BetterAuth ── must be mounted BEFORE express.json() ──────────────────────
// Handles: /api/auth/sign-in, /api/auth/sign-up, /api/auth/session, etc.
app.all('/api/auth/{*any}', toNodeHandler(auth as any));

// ── Core middleware ───────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const uploadsDir = path.resolve(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsDir), (_req: any, res: any) => {
  res.status(404).json({ error: 'File not found', path: _req.originalUrl });
});

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req: any, res: any) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/', routes);

// ── OpenAPI spec (raw JSON) ───────────────────────────────────────────────────
// Protected by a static key (OPENAPI_KEY env). Accepts ?key= or X-API-Key header.
app.get('/openapi.json', (req: any, res: any) => {
  const expected = process.env.OPENAPI_KEY;
  const provided = String(req.query.key ?? req.get('x-api-key') ?? '');
  const ok =
    !!expected &&
    provided.length === expected.length &&
    timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
  if (!ok) return res.status(401).json({ error: 'Unauthorized' });
  res.json(swaggerSpec);
});

// ── Swagger UI ────────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec as any));

// ── Global error handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Graceful shutdown ─────────────────────────────────────────────────────────
const shutdown = async () => {
  console.log('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// ── Start server (skipped in test environments) ───────────────────────────────
const shouldStartServer =
  process.env.NODE_ENV !== 'test' && process.env.VITEST !== 'true';

if (shouldStartServer) {
  app.listen(PORT, '0.0.0.0', () => {
    const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
    const publicUrl = process.env.PUBLIC_URL || null;
    console.log(`Server running on: ${baseUrl}`);
    if (publicUrl) {
      console.log(`Public server:     ${publicUrl}`);
      console.log(`API Documentation: ${publicUrl}/api-docs`);
    }
    console.log(`API Documentation: ${baseUrl}/api-docs`);
  });
}

export default app;
