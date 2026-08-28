# SIA Kampus Backend — Production Deployment

> Deploy the SIA Kampus API with a single command. No IDE needed.

## Quick Start

```bash
# 1. Navigate to the project root
cd /path/to/backend

# 2. Edit the production env file with your actual values
nano production/.env.production

# 3. Build and start everything
docker compose -f production/docker-compose.yml up -d --build

# 4. Check status
docker compose -f production/docker-compose.yml ps

# 5. View logs
docker compose -f production/docker-compose.yml logs -f app
```

The API will be available at **http://localhost:9000**

## What Gets Created

| Container             | Image             | Host Port | Purpose             |
| --------------------- | ----------------- | --------- | ------------------- |
| `sia_prod_postgres`   | postgres:15-alpine | 5434      | PostgreSQL database  |
| `sia_prod_mongodb`    | mongo:7.0-jammy   | 27018     | MongoDB for files    |
| `sia_prod_backend`    | (built locally)   | 9000      | Node.js API server   |

> **Note:** These use different container names, ports, volumes, and network
> than the existing dev setup, so both can run side by side without conflicts.

## Files

| File                  | Purpose                                    |
| --------------------- | ------------------------------------------ |
| `Dockerfile`          | Multi-stage build (compile TS → run JS)    |
| `docker-compose.yml`  | Orchestrates all 3 services                |
| `docker-entrypoint.sh`| DB migration, seed, and server startup     |
| `.env.production`     | Environment variables (edit before deploy) |
| `.dockerignore`       | Excludes dev files from build context      |

## Configuration

Edit `production/.env.production` before deploying. Key values to change:

- `BETTER_AUTH_SECRET` — generate a secure random string
- `JWT_SECRET` — generate a secure random string  
- `SMTP_USER` / `SMTP_PASS` — your email credentials
- `POSTGRES_PASSWORD` — database password
- `OPENAPI_KEY` — API key for OpenAPI spec access

### Custom Ports

If the default ports conflict, override them in `.env.production`:

```env
APP_PORT=9001
POSTGRES_PORT=5435
MONGODB_PORT=27019
```

## Commands

```bash
# Start all services
docker compose -f production/docker-compose.yml up -d --build

# Stop all services
docker compose -f production/docker-compose.yml down

# Stop and remove volumes (⚠ deletes all data)
docker compose -f production/docker-compose.yml down -v

# Rebuild after code changes
docker compose -f production/docker-compose.yml up -d --build

# View API logs
docker compose -f production/docker-compose.yml logs -f app

# View all logs
docker compose -f production/docker-compose.yml logs -f

# Check health
docker compose -f production/docker-compose.yml ps

# Enter the API container
docker exec -it sia_prod_backend sh

# Run Prisma Studio (inside container)
docker exec -it sia_prod_backend npx prisma studio
```

## Coexistence with Dev Containers

This production setup is fully isolated from the existing dev setup:

| Resource         | Dev (existing)      | Production (this)      |
| ---------------- | ------------------- | ---------------------- |
| Postgres port    | 5433                | 5434                   |
| MongoDB port     | 27017               | 27018                  |
| API port         | 8000                | 9000                   |
| Postgres name    | `sia_postgres`      | `sia_prod_postgres`    |
| MongoDB name     | `sia_mongodb`       | `sia_prod_mongodb`     |
| API name         | `sia_backend`       | `sia_prod_backend`     |
| Volumes          | `postgres_data`     | `sia_prod_postgres_data` |
| Network          | default             | `sia_prod_network`     |

Both can run simultaneously without any conflicts.
