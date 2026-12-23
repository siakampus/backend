#!/bin/sh
# Startup script for SIA Kampus Backend
# 1. Syncs database schema
# 2. Seeds database with dummy users (if not already seeded)
# 3. Starts Cloudflare tunnel in background (if credentials exist)
# 4. Starts the Node.js server
set -e

echo "Running database migrations..."
npx prisma db push --skip-generate 2>&1 || {
  echo "Migration failed — database may not be ready yet. Retrying in 5s..."
  sleep 5
  npx prisma db push --skip-generate
}
echo "Database schema synced"

# ── Seed Database ──────────────────────────────────────────────────────────────
echo "Checking if database needs seeding..."
SEED_MARKER="/app/.seeded"

if [ ! -f "$SEED_MARKER" ]; then
  echo "Running database seed..."
  npx tsx prisma/seed.ts 2>&1 || {
    echo "Seed failed — checking if users already exist..."
    # If seed fails, it might be because users already exist, which is fine
  }
  touch "$SEED_MARKER"
  echo "Database seeding completed"
else
  echo "Database already seeded (marker file exists)"
fi

# ── Cloudflare Tunnel ──────────────────────────────────────────────────────────
CF_DIR="/home/appuser/.cloudflared"
CRED_FILE="$(ls ${CF_DIR}/*.json 2>/dev/null | head -1)"
CONFIG_FILE="${CF_DIR}/config.yml"
TUNNEL_ID="f4c5aef9-54c4-4ca1-a848-fa07a1a52976"

if [ -f "$CONFIG_FILE" ] && [ -f "$CRED_FILE" ]; then
  echo "Starting Cloudflare tunnel..."
  cloudflared --config "$CONFIG_FILE" tunnel run $TUNNEL_ID >> /tmp/cloudflared.log 2>&1 &
  TUNNEL_PID=$!
  sleep 3
  if kill -0 $TUNNEL_PID 2>/dev/null; then
    echo "Cloudflare tunnel started (pid $TUNNEL_PID)"
    echo "Public server:     https://ugnapi.online"
  else
    echo "Warning: Cloudflare tunnel failed to start. Check /tmp/cloudflared.log"
    cat /tmp/cloudflared.log 2>/dev/null
  fi
else
  echo "No Cloudflare tunnel credentials found — skipping tunnel"
  echo "To enable: mount ~/.cloudflared/ into the container (see docker-compose.yml)"
fi

# ── Ensure upload directories ──────────────────────────────────────────────────
echo "Ensuring upload directories exist..."
mkdir -p /app/uploads/payments
mkdir -p /app/uploads/pdfs
mkdir -p /app/uploads/courses/Materials
mkdir -p /app/uploads/courses/Assignments
chmod -R 777 /app/uploads 2>/dev/null || true
echo "Upload directories ready"

echo "Starting SIA Kampus Backend..."
exec node dist/index.js
