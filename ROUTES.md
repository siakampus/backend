# Routes Structure - Consolidated

This document describes the consolidated routes organization using a single `/src/routes.js` file.

## Single Routes File

### `/src/routes.js`

Main router that handles all application routes:

#### Route Mappings:

- **Auth Routes** (`/auth`):

  - Login and registration endpoints
  - User authentication endpoints
  - Registration section endpoints (`/auth/registration`)

- **Admission Data Routes** (`/admissiondata`):

  - Personal data endpoints (now called admission data)
  - All routes require authentication via `authenticateJWT` middleware

- **File Routes** (`/api/files`):

  - File upload endpoints
  - File retrieval endpoints

- **Admin Routes** (`/admin`):
  - Admin registration management
  - Admin user management

## Controllers Used:

- `loginRegisterController` - handles login/registration
- `authController` - handles authentication
- `registrationController` - handles registration sections
- `personalDataController` - handles admission data
- `fileController` - handles file operations
- `adminController` - handles admin operations

## URL Mappings:

The consolidated structure maintains the same URL paths:

- `GET /auth/profile` → `authController`
- `POST /auth/login` → `loginRegisterController`
- `POST /auth/registration/section/{id}/save` → `registrationController`
- `GET /admissiondata/{type}` → `personalDataController` (with auth)
- `PUT /admissiondata/lock` → `personalDataController` (with auth)
- `POST /api/files/upload/{type}` → `fileController`
- `GET /admin/registrations` → `adminController`

## Benefits:

1. **Simplified Structure**: Single file for all routes
2. **Easy Maintenance**: All route definitions in one place
3. **Clear Dependencies**: All imports visible at the top
4. **No Breaking Changes**: Same API endpoints maintained
