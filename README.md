# SIA Backend - Student Information System

A Node.js backend service built with Express.js, Prisma ORM, and PostgreSQL for managing student information system.

## 🚀 Quick Start with Docker

### Prerequisites

- Docker and Docker Compose installed
- Git installed

### 🐳 Container Setup

1. **Clone and Build the Container**

   ```bash
   git clone <repository-url>
   cd backend
   docker-compose up --build
   ```

   **Note**: This starts both the application container and the PostgreSQL database.

2. **Access the Container**

   ```bash
   docker-compose exec server sh
   ```

3. **Install pnpm and Dependencies (First Time Setup)**

   ```bash
   # Install pnpm globally (if not already installed)
   npm install -g pnpm

   # Install project dependencies
   pnpm i

   # Approve build scripts when prompted (select all and approve)
   ```

4. **Setup Steps (Run these commands in order inside the container):**

   ```bash
   # Step 1: Generate Prisma client
   pnpm gen:orm

   # Step 2: Generate routes (placeholder for future implementation)
   pnpm gen:routes

   # Step 3: Check database connection (database should already be running)
   pnpm db:up

   # If database connection fails, run this from your HOST machine (outside container):
   # docker-compose up -d db

   # Step 4: Wait for database to be ready (give it 10-15 seconds)
   # You can check if it's ready by running: docker-compose logs db (from host)

   # Step 5: Migrate database
   pnpm db:migrate

   # Step 6: Seed database
   pnpm db:seed
   ```

5. **Start the Development Server**

   Open a new terminal window/tab and run:

   ```bash
   # Access the container in another terminal
   docker-compose exec server sh

   # Start the development server
   pnpm dev
   ```

6. **Database Inspection (Optional)**

   In yet another terminal, you can inspect the database:

   ```bash
   # Access the container
   docker-compose exec server sh

   # Start Prisma Studio
   pnpm db:serve
   ```

## 📋 Available Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `pnpm gen:orm`    | Generate Prisma client from schema       |
| `pnpm gen:routes` | Generate routes (placeholder for future) |
| `pnpm db:up`      | Check PostgreSQL database connection     |
| `pnpm db:migrate` | Run database migrations                  |
| `pnpm db:seed`    | Seed database with initial data          |
| `pnpm dev`        | Start development server with hot reload |
| `pnpm start`      | Start production server                  |
| `pnpm db:serve`   | Open Prisma Studio (database inspector)  |

## 🔧 Environment Variables

The project uses these environment variables (already configured in `.env`):

```env
# Database Configuration
DATABASE_URL="postgresql://postgres:password@db:5432/sia_backend"

# Application Configuration
NODE_ENV="development"
PORT=8000

# Authentication Configuration
BETTER_AUTH_SECRET="your-secret-key"
BETTER_AUTH_URL="http://localhost:8000"

# Email Configuration (for production)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-app-password"
FROM_EMAIL="noreply@sia.com"
```

**Note**: In development mode, the system uses Ethereal Email for testing. No email configuration is required for development.

## 📁 Project Structure

```
├── src/
│   ├── controller/         # Route controllers
│   │   └── authcontrollers.js
│   ├── middleware/         # Custom middleware
│   │   └── auth.js
│   └── index.js           # Main application file
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.js           # Database seed file
├── generated/             # Generated Prisma client
├── compose.yaml          # Docker services configuration
├── Dockerfile            # Container configuration
├── .env                  # Environment variables
└── package.json          # Dependencies and scripts
```

## 🔐 Authentication API

The API supports a secure two-step email verification registration process with role-based access.

### 📧 Email Verification Registration Flow

**Step 1: Request Email Verification**

```bash
curl -X POST http://localhost:8000/auth/request-verification \
  -H "Content-Type: application/json" \
  -d '{"email": "newuser@example.com"}'
```

- System sends 6-digit verification code to the provided email
- Code expires in 15 minutes
- Check your email inbox for the verification code

**Step 2: Complete Registration with Password and Profile Data**

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "verificationCode": "123456",
    "password": "securePassword123",
    "role": "student",
    "userData": {
      "fullName": "John Doe",
      "motherName": "Jane Doe",
      "nik": "1234567890",
      "phoneNumber": "+1234567890",
      "gender": "male",
      "birthPlace": "Jakarta",
      "dateOfBirth": "1990-01-01"
    }
  }'
```

### Sample Accounts (Created by seed)

- **Admin**: `admin@sia.com` / `admin123`
- **Student**: `student@sia.com` / `student123`
- **Lecturer**: `lecturer@sia.com` / `lecturer123`

### Login User

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@sia.com",
    "password": "student123"
  }'
```

**Supported roles:** `student`, `lecturer`

## 📚 API Endpoints

Once the server is running:

- **API Base**: http://localhost:8000
- **Swagger Documentation**: http://localhost:8000/api-docs
- **Health Check**: http://localhost:8000/health
- **Database Studio**: http://localhost:5555 (after running `pnpm db:serve`)

### Authentication Endpoints

| Endpoint                     | Method | Description                                     |
| ---------------------------- | ------ | ----------------------------------------------- |
| `/auth/request-verification` | POST   | Request email verification code                 |
| `/auth/verify-code`          | POST   | Verify email code (optional step)               |
| `/auth/register`             | POST   | Complete registration with password and profile |
| `/auth/login`                | POST   | User login                                      |

## 🗃️ Database Schema

The application manages a comprehensive student information system with:

- **Users**: Authentication and user management with roles
- **Students**: Student profiles and academic information
- **Lecturers**: Faculty profiles and course assignments
- **Classes**: Course and class management
- **Grades**: Student grade tracking and reporting
- **Attendance**: Student attendance records
- **Messages**: Internal messaging system
- **Bills & Payments**: Financial management and billing
- **Registration**: Student registration workflow

## 🔄 Development Workflow

### Container Management

**Rebuild Container:**

```bash
docker-compose down
docker-compose up --build
```

**View Logs:**

```bash
# Application logs
docker-compose logs server

# Database logs
docker-compose logs db

# Follow logs in real-time
docker-compose logs -f server
```

**Stop Services:**

```bash
# Stop all services
docker-compose down

# Stop only database
docker-compose stop db
```

### Database Management

**Reset Database:**

```bash
# Inside container
pnpm db:migrate -- --reset
pnpm db:seed
```

**Check Database Status:**

```bash
# Check if database is running
docker-compose ps

# Check database logs
docker-compose logs db
```

**Manual Database Connection:**

```bash
# Connect to PostgreSQL directly
docker-compose exec db psql -U postgres -d sia_backend
```

## 🛠️ Troubleshooting

### Common Issues

**0. pnpm Command Not Found**

```bash
# If you get "bash: pnpm: command not found"
npm install -g pnpm

# Verify installation
pnpm --version

# Install dependencies
pnpm i

# If prompted about build scripts, select all and approve
```

**1. Database Connection Failed**

```bash
# Check if database is running (from host machine, not inside container)
docker-compose ps

# If database is not running, start it from host machine
docker-compose up -d db

# Inside container, check database connection
pnpm db:up

# Wait 10-15 seconds, then retry migrations
pnpm db:migrate
```

**2. Port Already in Use**

- Stop any services using port 8000 or 5432
- Or modify ports in `compose.yaml`
- Rebuild container: `docker-compose up --build`

**3. Prisma Client Not Generated**

```bash
# Regenerate Prisma client
pnpm gen:orm

# If still issues, clear and regenerate
rm -rf generated/
pnpm gen:orm
```

**4. Migration Errors**

```bash
# Reset and retry migrations
pnpm db:migrate -- --reset
pnpm db:migrate
pnpm db:seed
```

**5. Container Won't Start**

```bash
# Clean Docker cache
docker system prune -a

# Rebuild from scratch
docker-compose down
docker-compose up --build
```

### Development Tips

- **Hot Reload**: The development server automatically restarts on file changes
- **Database Persistence**: Data is stored in Docker volumes and persists between container restarts
- **Multiple Terminals**: You can have multiple terminal sessions in the same container
- **Network Access**: Services communicate via Docker network names (`db` for database)

## 🧪 Testing the Setup

After completing all setup steps, test with these commands:

```bash
# Health check
curl http://localhost:8000/health

# Test registration
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"test123","role":"student"}'

# Test login with seeded account
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@sia.com","password":"student123"}'
```

Expected responses should return JSON with success messages and user data.

## � JWT Authentication & Authorization

### Overview

This backend implements comprehensive JWT (JSON Web Token) authentication with role-based authorization using BetterAuth. The system supports email verification, secure password hashing, and role-based access control.

### Authentication Flow

1. **Registration**: Email verification required before account creation
2. **Login**: Returns JWT token with user data and 24-hour expiration
3. **Authorization**: Role-based middleware protects specific routes
4. **Token Refresh**: Extend session without re-authentication

### 🎫 JWT Token Structure

Login successful response includes a JWT token:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "24h",
  "user": {
    "id": "user-uuid",
    "email": "user@example.com",
    "role": "student"
  },
  "message": "Login successful"
}
```

### 🛡️ Protected Routes

#### Authentication Required Routes

- `GET /auth/profile` - Get user profile
- `POST /auth/refresh-token` - Refresh JWT token

#### Role-Based Authorization Routes

- `GET /auth/student-only` - Students only
- `GET /auth/lecturer-only` - Lecturers only
- `GET /auth/student-or-lecturer` - Students or Lecturers

### 📨 API Usage Examples

#### 1. Request Email Verification

```bash
curl -X POST http://localhost:8000/auth/request-verification \
  -H "Content-Type: application/json" \
  -d '{"email": "student@example.com"}'
```

#### 2. Verify Email Code

```bash
curl -X POST http://localhost:8000/auth/verify-code \
  -H "Content-Type: application/json" \
  -d '{"email": "student@example.com", "code": "123456"}'
```

#### 3. Register User

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "password": "securepassword123",
    "role": "student"
  }'
```

#### 4. Login

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@example.com",
    "password": "securepassword123"
  }'
```

#### 5. Access Protected Route

```bash
# Use the token from login response
curl -X GET http://localhost:8000/auth/profile \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

#### 6. Test Role-Based Access

```bash
# Student accessing student-only route (should succeed)
curl -X GET http://localhost:8000/auth/student-only \
  -H "Authorization: Bearer STUDENT_JWT_TOKEN"

# Student accessing lecturer-only route (should fail with 403)
curl -X GET http://localhost:8000/auth/lecturer-only \
  -H "Authorization: Bearer STUDENT_JWT_TOKEN"
```

#### 7. Refresh Token

```bash
curl -X POST http://localhost:8000/auth/refresh-token \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE"
```

### 🧪 Testing JWT Authentication

Run the comprehensive test suite:

```bash
# Inside the container
node test-jwt-auth.js
```

This script tests:

- ✅ Registration flow with email verification
- ✅ Login and JWT token generation
- ✅ Protected route access with valid tokens
- ✅ Role-based authorization (403 for insufficient permissions)
- ✅ Token refresh functionality
- ✅ Invalid token rejection (401 unauthorized)

### 🔧 JWT Middleware Usage

#### In your route files:

```javascript
import {
  authenticateJWT,
  requireStudent,
  requireLecturer,
} from '../middleware/auth.js';

// Protect route with authentication only
router.get('/protected', authenticateJWT, (req, res) => {
  res.json({ user: req.user, message: 'Access granted' });
});

// Protect route with role-based authorization
router.get('/student-only', authenticateJWT, requireStudent, (req, res) => {
  res.json({ message: 'Student access granted' });
});

// Multiple role access
router.get(
  '/staff-only',
  authenticateJWT,
  requireRole('lecturer', 'admin'),
  (req, res) => {
    res.json({ message: 'Staff access granted' });
  }
);
```

### 🔑 Environment Variables

Ensure these are set for JWT functionality:

```env
# JWT Secret (required for token signing/verification)
JWT_SECRET=your-super-secret-jwt-key-here

# Base URL for BetterAuth (required)
BASE_URL=http://localhost:8000

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/dbname

# Email (for verification)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### 🚨 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Expiration**: 24-hour token lifetime
- **Role Validation**: Server-side role checking
- **Email Verification**: Required before registration
- **Token Verification**: BetterAuth JWT verification
- **Error Handling**: Comprehensive error responses
- **CORS Protection**: Configured for development

### 🎯 Role-Based Authorization

The system supports these roles:

- `student` - Basic user access
- `lecturer` - Educational staff access
- `admin` - Full system access (if implemented)

Middleware functions available:

- `authenticateJWT` - Verify valid token
- `requireStudent` - Student role required
- `requireLecturer` - Lecturer role required
- `requireStudentOrLecturer` - Either role accepted
- `requireRole(...roles)` - Custom role requirements

### 📚 **Consolidated API Documentation**

**All API documentation is now centralized in `src/index.js`** for better maintainability:

#### **✅ Features:**
- **Complete OpenAPI 3.0 Specification** - Comprehensive API documentation
- **Interactive Swagger UI** - Test endpoints directly in browser  
- **Inline Documentation** - All endpoint definitions in single file
- **Schema Definitions** - Reusable components for requests/responses
- **Authentication Integration** - Bearer token support for protected routes
- **Organized by Tags** - Grouped by functionality (Auth, Guest Registration, etc.)

#### **📖 Access Documentation:**
```
http://localhost:8000/api-docs
```

#### **🗂️ Documentation Organization:**

| Tag | Description | Endpoints |
|-----|-------------|-----------|
| **Authentication** | Basic auth & token management | `/auth/login`, `/auth/refresh-token` |
| **Guest Registration** | Open registration with any email | `/auth/register-guest` |
| **Student Verification** | University email verification | `/auth/request-student-verification` |
| **Student Profile** | Complete student data | `/auth/upgrade-to-student` |
| **Protected Routes** | Role-based access control | `/auth/profile`, `/auth/student-only` |
| **System** | Health & monitoring | `/health` |

#### **🔧 Technical Implementation:**
- **No External Dependencies**: Removed `swagger-jsdoc` dependency
- **Single Source of Truth**: All documentation in `src/index.js`
- **Easy Maintenance**: Update docs alongside server configuration
- **Rich Schema Support**: Complete request/response examples
- **Security Definitions**: JWT Bearer token authentication
- 🎯 Role-based endpoint organization

## �📝 Important Notes

- **pnpm Required**: Always install pnpm first with `npm install -g pnpm` then run `pnpm i` before following setup steps
- **PostgreSQL Control**: The database does NOT auto-start when opening/rebuilding the container
- **Manual Setup**: Follow the exact steps in order for proper initialization
- **Data Persistence**: Database data is preserved in Docker volumes
- **Development Mode**: Hot reloading is enabled for efficient development
- **Security**: Passwords are properly hashed using bcrypt
- **Role Validation**: Only `student` and `lecturer` roles are accepted during registration
- **JWT Security**: Tokens expire in 24 hours and must be refreshed
- **Email Verification**: Required for all new registrations

## 🤝 Contributing

1. Follow the container setup steps exactly as documented
2. Make your changes and test thoroughly
3. Ensure all tests pass and API endpoints work correctly
4. Test JWT authentication and authorization flows
5. Submit a pull request with detailed description

## 📞 Support

For issues:

1. Check the troubleshooting section above
2. Review container and database logs
3. Ensure all setup steps were followed in order
4. Test JWT authentication with provided examples
5. Contact the development team if issues persist
