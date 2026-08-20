type CorsRequestLike = {
  headers: {
    origin?: string;
  };
};

type CorsCallback = (
  error: Error | null,
  options?: {
    origin?: boolean | string;
    credentials?: boolean;
    exposedHeaders?: string[];
  },
) => void;

type CorsOptionsDelegate = (
  req: CorsRequestLike,
  callback: CorsCallback,
) => void;

export const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:8000',
  'http://127.0.0.1:8000',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  // Production Vercel frontend
  'https://frontend-steel-theta-56.vercel.app',
  // Public API via ngrok tunnel
  'https://freezing-shaft-synthetic.ngrok-free.dev',
];

const toOrigin = (urlValue: string | undefined): string | null => {
  if (!urlValue) {
    return null;
  }

  try {
    return new URL(urlValue).origin;
  } catch {
    return null;
  }
};

export function parseCorsOrigins(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

// Regex patterns for dynamic tunnel/preview origins (checked at request time,
// not stored in the trustedOrigins array — see createCorsOptions).
export const ALLOWED_ORIGIN_PATTERNS: RegExp[] = [
  /^https:\/\/frontend-steel-theta-56(?:-[a-z0-9]+)?\.vercel\.app$/,
  // Cloudflare quick-tunnels (trycloudflare.com) — rotate on every restart
  /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/,
  // ngrok tunnels
  /^https:\/\/[a-z0-9-]+\.ngrok-free\.app$/,
  /^https:\/\/[a-z0-9-]+\.ngrok\.io$/,
];

export function getAllowedCorsOrigins(): string[] {
  const configuredOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
  const derivedOrigins = [
    toOrigin(process.env.BASE_URL),
    toOrigin(process.env.BETTER_AUTH_URL),
    toOrigin(process.env.VERCEL_URL),
  ].filter((origin): origin is string => Boolean(origin));

  const defaultsWithDerived = [
    ...new Set([...DEFAULT_ALLOWED_ORIGINS, ...derivedOrigins]),
  ];

  return configuredOrigins.length > 0 ? configuredOrigins : defaultsWithDerived;
}

export function createCorsOptions(): CorsOptionsDelegate {
  const allowedOrigins = getAllowedCorsOrigins();
  const isDev = process.env.NODE_ENV !== 'production';

  return (req, callback) => {
    const requestOrigin = req.headers.origin;

    if (!requestOrigin) {
      callback(null, { origin: true, credentials: true });
      return;
    }

    // In development, allow all origins (supports forwarded ports, tunnels, etc.)
    if (isDev) {
      callback(null, {
        origin: requestOrigin,
        credentials: true,
        exposedHeaders: ['set-auth-token', 'x-better-auth-version'],
      });
      return;
    }

    const isExactMatch = allowedOrigins.includes(requestOrigin);
    const isPatternMatch = ALLOWED_ORIGIN_PATTERNS.some((re) =>
      re.test(requestOrigin),
    );

    if (isExactMatch || isPatternMatch) {
      callback(null, {
        origin: requestOrigin,
        credentials: true,
        exposedHeaders: ['set-auth-token', 'x-better-auth-version'],
      });
      return;
    }

    callback(null, { origin: false, credentials: true });
  };
}
