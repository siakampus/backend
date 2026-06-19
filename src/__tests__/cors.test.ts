import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import cors from 'cors';
import { createCorsOptions, getAllowedCorsOrigins } from '../utils/cors.js';

const originalCorsOrigin = process.env.CORS_ORIGIN;
const originalNodeEnv = process.env.NODE_ENV;
const originalVitest = process.env.VITEST;

const createTestApp = () => {
  const app = express();
  const corsOptions = createCorsOptions();

  app.use(cors(corsOptions));
  app.options('/{*any}', cors(corsOptions));
  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  return app;
};

describe('CORS access control', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env.CORS_ORIGIN = originalCorsOrigin;
    process.env.NODE_ENV = originalNodeEnv;
    process.env.VITEST = originalVitest;
  });

  it('parses the configured allowlist from env', () => {
    process.env.CORS_ORIGIN =
      'https://frontend.example.com, https://admin.example.com';

    expect(getAllowedCorsOrigins()).toEqual([
      'https://frontend.example.com',
      'https://admin.example.com',
    ]);
  });

  it('allows a configured origin on actual requests', async () => {
    process.env.CORS_ORIGIN = 'https://frontend.example.com';
    const app = createTestApp();

    const response = await request(app)
      .get('/health')
      .set('Origin', 'https://frontend.example.com');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(
      'https://frontend.example.com',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('rejects a disallowed origin on actual requests', async () => {
    process.env.NODE_ENV = 'production';
    process.env.CORS_ORIGIN = 'https://frontend.example.com';
    const app = createTestApp();

    const response = await request(app)
      .get('/health')
      .set('Origin', 'https://evil.example.com');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers preflight requests for an allowed origin', async () => {
    process.env.CORS_ORIGIN = 'https://frontend.example.com';
    const app = createTestApp();

    const response = await request(app)
      .options('/health')
      .set('Origin', 'https://frontend.example.com')
      .set('Access-Control-Request-Method', 'GET');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(
      'https://frontend.example.com',
    );
    expect(response.headers['access-control-allow-methods']).toContain('GET');
  });
});
