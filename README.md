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

   # Step 3: Start database service
   pnpm db:up

   # Step 4: Wait for database to be ready (give it 10-15 seconds)
   # You can check if it's ready by running: docker-compose logs db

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
| `pnpm db:up`      | Start PostgreSQL database service        |
| `pnpm db:migrate` | Run database migrations                  |
| `pnpm db:seed`    | Seed database with initial data          |
| `pnpm dev`        | Start development server with hot reload |
| `pnpm start`      | Start production server                  |
| `pnpm db:serve`   | Open Prisma Studio (database inspector)  |

## 🔧 Environment Variables

The project uses these environment variables (already configured in `.env`):

```env
DATABASE_URL="postgresql://postgres:password@db:5432/sia_backend"
NODE_ENV="development"
PORT=8000
BETTER_AUTH_SECRET="your-secret-key"
BETTER_AUTH_URL="http://localhost:8000"
```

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

The API supports user registration and authentication with role-based access.

### Sample Accounts (Created by seed)

- **Admin**: `admin@sia.com` / `admin123`
- **Student**: `student@sia.com` / `student123`
- **Lecturer**: `lecturer@sia.com` / `lecturer123`

### Register New User

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "securePassword123",
    "role": "student"
  }'
```

**Supported roles:** `student`, `lecturer`

### Login User

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student@sia.com",
    "password": "student123"
  }'
```

## 📚 API Access Points

Once the server is running:

- **API Base**: http://localhost:8000
- **Swagger Documentation**: http://localhost:8000/api-docs
- **Health Check**: http://localhost:8000/health
- **Database Studio**: http://localhost:5555 (after running `pnpm db:serve`)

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
# Check if database is running
docker-compose ps

# Start database service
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

## 📝 Important Notes

- **pnpm Required**: Always install pnpm first with `npm install -g pnpm` then run `pnpm i` before following setup steps
- **PostgreSQL Control**: The database does NOT auto-start when opening/rebuilding the container
- **Manual Setup**: Follow the exact steps in order for proper initialization
- **Data Persistence**: Database data is preserved in Docker volumes
- **Development Mode**: Hot reloading is enabled for efficient development
- **Security**: Passwords are properly hashed using bcrypt
- **Role Validation**: Only `student` and `lecturer` roles are accepted during registration

## 🤝 Contributing

1. Follow the container setup steps exactly as documented
2. Make your changes and test thoroughly
3. Ensure all tests pass and API endpoints work correctly
4. Submit a pull request with detailed description

## 📞 Support

For issues:

1. Check the troubleshooting section above
2. Review container and database logs
3. Ensure all setup steps were followed in order
4. Contact the development team if issues persist
