#!/bin/sh
# ─────────────────────────────────────────────────────────
# Startup script for SIA Kampus Backend (Production)
# 1. Syncs database schema
# 2. Seeds database with dummy users (if not already seeded)
# 3. Starts the Node.js server
# ─────────────────────────────────────────────────────────
set -e

echo "══════════════════════════════════════════════════════"
echo "  SIA Kampus Backend — Production Container Starting  "
echo "══════════════════════════════════════════════════════"

# ── Wait for Database ──────────────────────────────────────────────────────────
echo ""
echo "▶ Waiting for PostgreSQL to accept connections..."
MAX_RETRIES=12
RETRY_INTERVAL=5
RETRY_COUNT=0

while [ "$RETRY_COUNT" -lt "$MAX_RETRIES" ]; do
  if npx prisma db push --skip-generate 2>&1; then
    echo "✔ Database schema synced"
    break
  fi
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ "$RETRY_COUNT" -ge "$MAX_RETRIES" ]; then
    echo "✘ Failed to connect to database after ${MAX_RETRIES} attempts. Exiting."
    exit 1
  fi
  echo "⚠ Attempt $RETRY_COUNT/$MAX_RETRIES failed — retrying in ${RETRY_INTERVAL}s..."
  sleep "$RETRY_INTERVAL"
done

# ── Seed Database ──────────────────────────────────────────────────────────────
echo ""
echo "▶ Checking if database needs seeding..."
SEED_MARKER="/app/uploads/.seeded"

if [ ! -f "$SEED_MARKER" ]; then
  echo "  Running database seed..."
  npx tsx prisma/seed.ts 2>&1 || {
    echo "  ⚠ Seed failed — users may already exist (skipping)"
  }
  touch "$SEED_MARKER" 2>/dev/null || true
  echo "✔ Database seeding completed"
else
  echo "✔ Database already seeded (marker file exists)"
fi

# ── Ensure upload directories ──────────────────────────────────────────────────
echo ""
echo "▶ Ensuring upload directories exist..."
mkdir -p /app/uploads/payments
mkdir -p /app/uploads/pdfs
mkdir -p /app/uploads/courses/Materials
mkdir -p /app/uploads/courses/Assignments
chmod -R 777 /app/uploads 2>/dev/null || true
echo "✔ Upload directories ready"

# ── Start Server ───────────────────────────────────────────────────────────────
echo ""
echo "▶ Executing task: npm run server:start"
echo "  (dev server + Cloudflare tunnel on port ${PORT:-8000})"
echo "══════════════════════════════════════════════════════"
exec npm run server:start
