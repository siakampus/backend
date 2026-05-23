#!/bin/sh
# Startup script for SIA Kampus Backend
# Runs Prisma migrations then starts the Node.js server
set -e

echo "Running database migrations..."
npx prisma db push --skip-generate 2>&1 || {
  echo "Migration failed — database may not be ready yet. Retrying in 5s..."
  sleep 5
  npx prisma db push --skip-generate
}
echo "Database schema synced"

echo "Starting SIA Kampus Backend..."
exec node dist/index.js
