# ─────────────────────────────────────────────────────────
# SIA Kampus Backend — Production Dockerfile
# Multi-stage build: compile TypeScript → run compiled JS
#
# Build context should be the project root (..):
#   docker compose -f production/docker-compose.yml up -d
# ─────────────────────────────────────────────────────────

# ── Stage 1: Build ────────────────────────────────────────
FROM node:20-slim AS builder

WORKDIR /app

# Install OpenSSL for Prisma
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

# Copy dependency files first (better layer caching)
COPY package.json package-lock.json ./

# Install ALL dependencies (including devDependencies for tsc and tsx)
RUN npm ci

# Copy source code, prisma schema, tsconfig
COPY tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# Generate Prisma client (ignore ERD generator failure — not needed in production)
RUN mkdir -p /app/docs && npx prisma generate || npx prisma generate --generator client

# Compile TypeScript to JavaScript
RUN npx tsc

# ── Stage 2: Production ──────────────────────────────────
FROM node:20-slim AS production

WORKDIR /app

# Install OpenSSL (needed by Prisma at runtime) + curl (for healthcheck) + cloudflared (for tunnel)
RUN apt-get update && apt-get install -y openssl curl wget && \
    wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb && \
    dpkg -i cloudflared-linux-amd64.deb && \
    rm cloudflared-linux-amd64.deb && \
    rm -rf /var/lib/apt/lists/*

# Create non-root user
RUN groupadd -r appuser && useradd -r -g appuser -m appuser

# Copy dependency files
COPY package.json package-lock.json ./

# Install production dependencies + tsx (needed for seed script)
RUN npm ci --omit=dev && npm install tsx

# Copy compiled JS from builder
COPY --from=builder /app/dist ./dist

# Copy source files (needed for seed script imports)
COPY --from=builder /app/src ./src

# Copy Prisma schema (needed for db push) + generated client
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/generated ./generated
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy startup script
COPY production/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x docker-entrypoint.sh

# Create uploads directory and set permissions
RUN mkdir -p /app/uploads && chown -R appuser:appuser /app/uploads /app/dist /app/src /app/prisma

# Copy Cloudflare tunnel config and credentials (path must match config.yml credentials-file)
RUN mkdir -p /home/appuser/.cloudflared /home/node/.cloudflared && chown -R appuser:appuser /home/appuser/.cloudflared /home/node/.cloudflared
COPY --chown=appuser:appuser .cloudflared/ /home/appuser/.cloudflared/
COPY --chown=appuser:appuser .cloudflared/ /home/node/.cloudflared/

# Switch to non-root user
USER appuser

# Expose the API port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

ENV NODE_ENV=production
ENV PORT=8000
ENV HOME=/home/node

# Start with entrypoint (runs migrations + seed then starts server)
CMD ["./docker-entrypoint.sh"]
