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

# ── Database Migration ─────────────────────────────────────────────────────────
echo ""
echo "▶ Running database migrations..."
npx prisma db push --skip-generate 2>&1 || {
  echo "⚠ Migration failed — database may not be ready yet. Retrying in 5s..."
  sleep 5
  npx prisma db push --skip-generate
}
echo "✔ Database schema synced"

# ── Seed Database ──────────────────────────────────────────────────────────────
echo ""
echo "▶ Checking if database needs seeding..."
SEED_MARKER="/app/.seeded"

if [ ! -f "$SEED_MARKER" ]; then
  echo "  Running database seed..."
  npx tsx prisma/seed.ts 2>&1 || {
    echo "  ⚠ Seed failed — users may already exist (skipping)"
  }
  touch "$SEED_MARKER"
  echo "✔ Database seeding completed"
else
  echo "✔ Database already seeded (marker file exists)"
fi

# ── Start Server ───────────────────────────────────────────────────────────────
echo ""
echo "▶ Executing task: npm run server:start"
echo "  (dev server + Cloudflare tunnel on port ${PORT:-8000})"
echo "══════════════════════════════════════════════════════"
exec npm run server:start
