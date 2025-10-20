# Backend SIA - Project Structure Documentation

## 📁 Directory Structure Overview

```
backend/
├── __mocks__/              # Mock objects untuk testing (Jest mocks)
├── __tests__/              # Unit & Integration tests
├── generated/              # Auto-generated code (Prisma Client)
├── prisma/                 # Database schema & migrations
├── scripts/                # Utility scripts
├── src/                    # Source code utama
│   ├── controller/         # HTTP request/response handlers
│   ├── dto/                # Data Transfer Objects & Mappers
│   ├── middleware/         # Request processing & validation
│   ├── models/             # Data models (MongoDB)
│   ├── repositories/       # Database access layer
│   ├── services/           # Business logic layer
│   └── utils/              # Helper functions & utilities
├── uploads/                # File storage untuk upload
└── config files            # Environment, Docker, Jest, etc.
```

---

## 🏗️ Architecture Overview

### **Clean Layered Architecture**

Project ini menggunakan **5-layer architecture** dengan separation of concerns yang jelas:

```
┌──────────────────────────────────────────────┐
│              CLIENT (HTTP Request)           │
└────────────────────┬─────────────────────────┘
                     │
          ┌──────────▼──────────┐
          │   1. MIDDLEWARE     │  → Auth, Validation, Error Handling
          └──────────┬──────────┘
                     │
          ┌──────────▼──────────┐
          │   2. CONTROLLER     │  → Route handlers, HTTP layer
          └──────────┬──────────┘
                     │
          ┌──────────▼──────────┐
          │   3. SERVICE        │  → Business logic
          └──────────┬──────────┘
                     │
          ┌──────────▼──────────┐
          │   4. REPOSITORY     │  → Database queries (Prisma)
          └──────────┬──────────┘
                     │
          ┌──────────▼──────────┐
          │   5. DTO/MAPPER     │  → Transform data untuk response
          └──────────┬──────────┘
                     │
          ┌──────────▼──────────┐
          │     DATABASE        │  → PostgreSQL + MongoDB
          └─────────────────────┘
```

---

## 📂 Directory Responsibilities

### **1. `src/controller/`** - HTTP Layer
**Fungsi:** Handle HTTP requests & responses  
**Tanggung Jawab:**
- Terima request dari client
- Validasi basic input
- Panggil service layer
- Return HTTP response
- **TIDAK** boleh ada business logic

**Contoh:** `adminController.js`, `authcontrollers.js`

---

### **2. `src/services/`** - Business Logic Layer
**Fungsi:** Implementasi logika bisnis aplikasi  
**Tanggung Jawab:**
- Business rules & validations
- Orchestrasi antara repository & mapper
- Error handling business-level
- Coordinate multiple operations

**Contoh:** `registrationService.js`, `authService.js`

---

### **3. `src/repositories/`** - Data Access Layer ⭐ NEW
**Fungsi:** Semua interaksi dengan database  
**Tanggung Jawab:**
- Query database (Prisma ORM)
- CRUD operations
- Filter, pagination, sorting
- Return raw database entities
- **TIDAK** ada business logic

**Contoh:** `registrationRepository.js`

---

### **4. `src/dto/`** - Data Transformation Layer ⭐ NEW
**Fungsi:** Transform data antara layers  
**Tanggung Jawab:**
- Map database entities → API responses
- Format data untuk frontend
- Expose hanya field yang diperlukan
- Structure response (data + metadata)

**Contoh:** `registrationMapper.js`

---

### **5. `src/middleware/`** - Request Processing
**Fungsi:** Pre-process & validate requests  
**Tanggung Jawab:**
- Authentication (JWT)
- Authorization (role-based)
- Input validation
- Error handling
- File upload processing

**Contoh:** `auth.js`, `roleAuth.js`, `validation.js`, `errorHandler.js`

---

### **6. `src/models/`** - Data Models
**Fungsi:** Define data structures  
**Tanggung Jawab:**
- MongoDB schema definitions
- Data model classes

---

### **7. `src/utils/`** - Utilities
**Fungsi:** Helper functions & shared code  
**Tanggung Jawab:**
- Database connections (Prisma, MongoDB)
- Validation helpers
- Common utilities

---

### **8. `__tests__/`** - Testing
**Fungsi:** Unit & integration tests  
**Coverage:** 89 tests across 8 test suites
- Controller tests
- Service tests  
- Middleware tests
- DTO/Mapper tests
- Validation tests

---

### **9. `prisma/`** - Database Management
**Fungsi:** Database schema & migrations  
**Isi:**
- `schema.prisma` - Database schema
- `migrations/` - Version-controlled DB changes
- `seed.js` - Initial data seeder

---

## 🔄 Request Flow (End-to-End)

**Example:** `GET /admin/registrations?skip=0&take=10&status=pending`

```
1. CLIENT REQUEST
   ↓
2. MIDDLEWARE
   - authenticateJWT (verify token)
   - requireAdmin (check role)
   - validatePagination (validate params)
   - validateFilters (validate filters)
   ↓
3. CONTROLLER
   - Extract params
   - Call service
   ↓
4. SERVICE
   - Business logic
   - Call repository
   ↓
5. REPOSITORY
   - Prisma query database
   - Return raw data
   ↓
6. MAPPER/DTO
   - Transform data
   - Format response
   ↓
7. CONTROLLER
   - Return HTTP response
   ↓
8. CLIENT RECEIVES JSON
```

---

## 🎯 Layer Principles

### **Separation of Concerns**
Setiap layer memiliki tanggung jawab yang jelas dan terpisah:

| Layer | What it does | What it CANNOT do |
|-------|-------------|-------------------|
| **Controller** | HTTP handling | Business logic, Database queries |
| **Service** | Business logic | HTTP handling, Database queries |
| **Repository** | Database queries | Business logic, Response formatting |
| **DTO/Mapper** | Data transformation | Business logic, Database queries |
| **Middleware** | Request validation | Business logic |

### **Dependency Flow**
```
Controller → Service → Repository → Database
                ↓
            DTO/Mapper
```

**Rules:**
- ✅ Upper layer dapat call lower layer
- ❌ Lower layer TIDAK boleh call upper layer
- ✅ Each layer independent & testable

---

## 📊 Architecture Benefits

### **1. Maintainability**
- Mudah mencari & fix bugs
- Setiap layer punya fokus jelas

### **2. Testability**
- Setiap layer dapat di-test terpisah
- Easy mocking & isolation

### **3. Scalability**
- Mudah menambah fitur baru
- Reusable components

### **4. Flexibility**
- Ganti database? Ubah repository saja
- Ganti response format? Ubah DTO saja
- Ganti business rule? Ubah service saja

---

## 🆕 New Architecture Components

**Penambahan 2 Layer Baru:**

### **Repository Layer** (`src/repositories/`)
- Pisahkan database logic dari service
- Centralized data access
- Easy switch database/ORM

### **DTO/Mapper Layer** (`src/dto/`)
- Konsisten response format
- Expose minimal fields (security)
- Transform complex data structures

---

## 🔧 Tech Stack

- **Backend Framework:** Express.js
- **Database ORM:** Prisma (PostgreSQL)
- **NoSQL Database:** MongoDB (file storage)
- **Authentication:** JWT
- **Testing:** Jest
- **Package Manager:** pnpm
- **Containerization:** Docker

---

## 📈 Quality Metrics

- ✅ **89 tests passing** (100% success rate)
- ✅ **5 architecture layers** (clean separation)
- ✅ **8 test suites** (comprehensive coverage)
- ✅ **Centralized error handling**
- ✅ **Role-based access control**
- ✅ **Clean code principles**

---

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Setup database
npx prisma migrate dev

# Run tests
npm test

# Start server
pnpm dev
```

---

**Architecture Type:** Layered (N-Tier) Architecture  
**Pattern:** Repository Pattern + DTO Pattern  
**Principle:** Separation of Concerns, Single Responsibility  
**Last Updated:** January 2025
