# SIA Backend - Student Information System

A Node.js backend service built with Express.js, Prisma ORM, and PostgreSQL for managing student information system.

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Git installed

### 1. Clone and Start

```bash
git clone <repository-url>
cd backend
docker-compose up --build
```

### 2. Setup Database (Run inside container)

```bash
# Access container
docker-compose exec server sh

# Install dependencies (first time only)
npm install -g pnpm
pnpm i

# Setup database
pnpm gen:orm
pnpm db:migrate
pnpm db:seed
```

### 3. Start Development Server

```bash
# In container
pnpm dev
```

### CORS Configuration

Set `CORS_ORIGIN` to the frontend origin or comma-separated origins that should be allowed to call the API.

```bash
CORS_ORIGIN="http://localhost:3000,http://localhost:5173"
```

## API Access

- **API Base**: http://localhost:8000
- **Documentation**: http://localhost:8000/api-docs
- **Health Check**: http://localhost:8000/health

#### Documentation

- **API Docs**: http://localhost:8000/api-docs
- Database Schema: see `DATABASE_SCHEMA.md`
- Deployment Guide: see `README_DEPLOYMENT.md`
- API Routes Overview: see `ROUTES.md`

## Test Accounts

| Role       | Email             | Password    |
| ---------- | ----------------- | ----------- |
| Admin      | admin@sia.com     | admin123    |
| Manager    | manager@sia.com   | manager123  |
| Student    | student@sia.com   | student123  |
| Student 2  | student2@sia.com  | student123  |
| Lecturer   | lecturer@sia.com  | lecturer123 |
| Lecturer 2 | lecturer2@sia.com | lecturer123 |
| Guest      | guest@sia.com     | guest123    |
| Guest 2    | guest2@sia.com    | guest123    |

## Quick Test

```bash
# Health check
curl http://localhost:8000/health

# Login test
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@sia.com","password":"student123"}'
```

## Available Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `pnpm dev`        | Start development server     |
| `pnpm start`      | Start production server      |
| `pnpm gen:orm`    | Generate Prisma client       |
| `pnpm db:migrate` | Run database migrations      |
| `pnpm db:seed`    | Seed database with test data |
| `pnpm db:serve`   | Open database studio         |

## Key Features

- **Email Verification**: Working email verification system for registration
- **JWT Authentication**: Secure token-based authentication
- **Role-Based Access**: Student, Lecturer, Guest, Admin roles
- **Student Registration**: Complete multi-step registration workflow
- **File Upload**: Document upload system with PostgreSQL metadata
- **API Documentation**: Interactive Swagger UI

## Known Issues

- **Email SMTP**: Requires Gmail App Password for production email sending
- **Development**: Uses test email accounts for development mode

## Troubleshooting

**Database connection failed?**

```bash
# From host machine
docker-compose up -d db
```

**Container issues?**

```bash
# Rebuild
docker-compose down
docker-compose up --build
```

**Need fresh start?**

```bash
# Reset database
pnpm db:migrate -- --reset
pnpm db:seed
```
