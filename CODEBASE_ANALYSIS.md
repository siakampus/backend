# Student Information System (SIA) - Backend Codebase Analysis

## Executive Summary

This is a TypeScript/Express.js backend for a Student Information System (SIA) that handles user authentication, student registration, personal data management, payments, and admin controls. The system uses PostgreSQL with Prisma ORM and supports role-based access control (guest, student, lecturer, admin).

---

## 1. CONTROLLERS OVERVIEW

### Authentication & User Management Controllers

#### 1.1 `authcontrollers.ts`

- **Purpose**: Handles JWT-based authentication and user profile management
- **Key Functions**:
  - `getProfile()` - Retrieves authenticated user's profile
  - `studentOnlyRoute()` - Protected route for students only
  - `lecturerOnlyRoute()` - Protected route for lecturers only
  - `studentOrLecturerRoute()` - Protected route for students or lecturers
  - `refreshToken()` - Refreshes JWT token
- **Dependencies**: `authService`, `authenticateJWT` middleware
- **Auth**: ✅ All endpoints require JWT authentication

#### 1.2 `loginregistercontrollers.ts`

- **Purpose**: Handles registration and login workflows with email verification
- **Key Functions**:
  - `requestVerification()` - Initiates email verification process (no auth required)
  - `verifyCode()` - Verifies email verification code (no auth required)
  - `registerUser()` - Completes user registration with CAPTCHA (no auth required)
  - `loginUser()` - Authenticates user and returns JWT token (no auth required)
  - `requestStudentVerification()` - Student role upgrade request
  - `verifyStudent()` - Verifies student role upgrade
  - `upgradeToStudent()` - Completes upgrade to student role
- **Dependencies**: `authService`, `emailService`, `captchaService`
- **Auth**: Mixed (some public, some JWT-protected)
- **CAPTCHA Integration**: Optional Cloudflare Turnstile verification

### Registration Controllers

#### 1.3 `registrationController.ts`

- **Purpose**: Manages student registration sections and data submission
- **Key Functions**:
  - `getRegistrationSections()` - Fetches all visible registration sections
  - `getRegistrationSectionById()` - Gets specific section with fields
  - `getFormattedRegistrationData()` - Gets student's registration data in formatted view
  - `saveRegistrationSubsection()` - Saves data to a subsection by name
  - `saveRegistrationSubsectionById()` - Saves data to a subsection by ID
  - `saveRegistrationSection()` - Saves entire section data
  - `getStudentRegistrationData()` - Gets authenticated student's registration data
- **Dependencies**: `registrationSectionService`, `registrationService`
- **Auth**: ✅ All endpoints require JWT authentication

#### 1.4 `studentRegistrationResultController.ts`

- **Purpose**: Allows students to view their registration status and admission results
- **Key Functions**:
  - `getRegistrationResult()` - Gets student's registration result (passed/failed)
  - `getDetailedResult()` - Gets detailed result with admission path information
- **Dependencies**: `studentRegistrationResultService`
- **Auth**: ✅ All endpoints require JWT authentication

### Personal Data & User Profile Controllers

#### 1.5 `personalDataController.ts`

- **Purpose**: Manages student's personal/admission data (KK, KTP files, personal info)
- **Key Functions**:
  - `getPersonalData()` - Fetches personal data entry (type-based: e.g., 'personal', 'documents')
  - `updatePersonalData()` - Updates personal data with file uploads (KK, KTP)
  - `lockPersonalData()` - Student locks their personal data (submit final)
  - `generatePdf()` - Generates certificate of participant PDF
  - `getPersonalDataLockStatus()` - Checks if personal data is locked
  - `updateContactData()` - Updates contact information
  - `updateDocumentData()` - Updates document file references
- **Dependencies**: `personalDataService`, `personalDataMapper`
- **Auth**: ✅ All endpoints require JWT authentication
- **File Handling**: Supports multi-field file uploads (KK, KTP documents)

#### 1.6 `userController.ts`

- **Purpose**: Manages user profile and account settings
- **Key Functions**:
  - `getUserProfile()` - Gets user profile with registration data
  - `updatePhoneNumber()` - Updates user's phone number
  - `uploadProfilePicture()` - Uploads profile picture
  - `getProfilePicture()` - Downloads profile picture
  - `deleteProfilePicture()` - Removes profile picture
  - `updateUserProfile()` - Updates user profile data
  - `deleteUserAccount()` - Account deletion (not fully implemented)
  - `changePassword()` - Password change (not fully implemented)
- **Dependencies**: `userDataService`
- **Auth**: ✅ All endpoints require JWT authentication
- **File Handling**: Profile picture upload via multipart form data

### Payment Controllers

#### 1.7 `paymentController.ts`

- **Purpose**: Handles payment proof uploads and payment status tracking
- **Key Functions**:
  - `uploadPaymentProof()` - Student uploads payment proof document
  - `getPaymentStatusByAdmissionPath()` - Gets payment status for specific admission path
  - `getPaymentStatus()` - Gets payment status by bill name and admission path
- **Dependencies**: `paymentService`
- **Auth**: ✅ All endpoints require JWT authentication
- **File Handling**: Payment proof file upload via multer

### Admin Controllers

#### 1.8 `adminController.ts`

- **Purpose**: Main admin router consolidating all admin endpoints
- **Key Routes Included**:
  - `/registrations` - List registrations (pagination, filters by status/faculty)
  - `/registrations/:id` - Get specific registration details
  - `/registrations/validate` - Validate registrations
  - Uses sub-controllers: `adminRegistrationResultController`, `adminLockController`, `AdminRegistrationConfigController`
- **Dependencies**: `registrationService`, `validationService`, `adminPersonalDataService`
- **Auth**: ✅ All endpoints require JWT + admin role

#### 1.9 `AdminRegistrationConfigController.ts`

- **Purpose**: Admin configuration of registration fields and sections
- **Key Functions**:
  - `GET /config` - Gets full registration configuration (sections, fields, visibility)
  - `PATCH /visibility` - Updates visibility of sections/fields (bulk)
  - `PATCH /fields/required` - Updates required status of fields (bulk)
- **Dependencies**: `adminRegistrationConfigService`
- **Auth**: ✅ Requires JWT + admin role

#### 1.10 `adminLockController.ts`

- **Purpose**: Admin management of registration locks
- **Key Functions**:
  - `POST /lock` - Locks student registrations (prevent further edits)
  - `PUT /:userId/unlock-registration` - Unlocks student registration
  - `PUT /:userId/unlock-personal-data` - Unlocks student's personal data
- **Dependencies**: `adminLockService`, `adminUnlockService`
- **Auth**: ✅ Requires JWT + admin role

#### 1.11 `adminRegistrationResultController.ts`

- **Purpose**: Admin sets registration acceptance/rejection and results
- **Key Functions**:
  - `PATCH /:id/result` - Sets registration result (accepted=true/false)
- **Dependencies**: `adminRegistrationResultService`
- **Auth**: ✅ Requires JWT + admin role

#### 1.12 `validationController.ts`

- **Purpose**: Registration validation and rule definition
- **Key Functions**:
  - `validateRegistration()` - Validates single registration
  - `validateMultipleRegistrations()` - Validates batch of registrations
  - `validateStudentRegistration()` - Student validates their own registration
  - `getValidationRules()` - Gets validation rules by admission path
- **Dependencies**: `validationService`, `validationMapper`
- **Auth**: Mixed (some admin-only)

### Admission Path Controller

#### 1.13 `admissionPathController.ts`

- **Purpose**: Manages admission paths and student admission path selection
- **Key Functions**:
  - `GET /active` - Lists active admission paths (public)
  - `POST /select` - Student selects an admission path
  - `GET /selected` - Gets student's selected admission path
  - `GET /` - Admin lists all admission paths with pagination
- **Dependencies**: `admissionPathService`
- **Auth**: Mixed (public read, JWT-protected write)

### File Management Controller

#### 1.14 `fileController.ts`

- **Purpose**: Generic file upload/download management
- **Key Functions**:
  - `uploadFile()` - Generic file upload
  - `getFile()` - Download file by ID
  - `deleteFile()` - Delete file by ID
  - `listUserFiles()` - List all files uploaded by current user
- **Dependencies**: `fileService`
- **Auth**: ✅ All endpoints require JWT authentication

---

## 2. SERVICES OVERVIEW

### Core Authentication & User Services

#### 2.1 `authService.ts`

- **Purpose**: User authentication and credential management
- **Key Methods**:
  - `isEmailRegistered(email)` - Checks if email exists
  - `verifyEmailToken(email, token)` - Verifies email verification token
  - `hashPassword(password)` - Hashes password using bcrypt
  - `comparePassword(password, hashedPassword)` - Validates password
  - `createUser(userData)` - Creates new user with registration
  - `authenticateUser(email, password)` - Authenticates user and returns JWT
  - `saveEmailToken(email)` - Saves email verification token
- **Dependencies**: Prisma, bcrypt
- **Business Logic**:
  - Generates JWT tokens with 24-hour expiration
  - Validates email verification codes
  - Creates user with associated Registration and RegistrationData records
  - Checks recordStatus is 'active' before authentication

#### 2.2 `userDataService.ts`

- **Purpose**: User data retrieval and profile management
- **Key Methods**:
  - `fetchUserRegistrationData(userId)` - Gets user with registration data
  - `fetchPersonalData(userId)` - Extracts personal fields only
  - `fetchContactData(userId)` - Extracts contact information
  - `fetchDocumentData(userId)` - Gets document file references
  - `updatePersonalData(userId, updateData)` - Updates user personal data
- **Dependencies**: Prisma, MongoDB (for file storage)

#### 2.3 `emailService.ts`

- **Purpose**: Email sending and verification
- **Key Methods**:
  - `sendVerificationEmail(email, verificationCode)` - Sends verification code via email
  - `isValidEmail(email)` - Validates email format
- **Email Configuration**:
  - SMTP configured via environment variables (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS)
  - Falls back to Ethereal Email for testing in development
  - Supports legacy EMAIL_USER/EMAIL_PASS variables
- **Dependencies**: nodemailer

### Registration & Section Management Services

#### 2.4 `registrationService.ts`

- **Purpose**: High-level registration data retrieval and formatting
- **Key Methods**:
  - `getStudentRegistrations(skip, take, filters)` - Paginated list of registrations (admin)
  - `getStudentRegistrationById(registrationId)` - Gets registration with all data
- **Filtering**: By registration status and programChoice1Faculty
- **Dependencies**: `registrationRepository`, `registrationMapper`

#### 2.5 `registrationSectionService.ts`

- **Purpose**: Manages registration sections, subsections, and field validation
- **Key Methods**:
  - `getAllSections()` - Gets all visible sections with fields and subsections
  - `getSectionById(sectionId)` - Gets specific section details
  - `getSubsectionById(subsectionId)` - Gets specific subsection
  - `saveSubsectionData(userId, sectionId, subsectionId, data)` - Saves form data
  - `validateSectionData(sectionId, data)` - Validates data against section requirements
  - `getFormattedStudentRegistration(userId)` - Gets student's complete registration formatted
- **Validation Logic**:
  - Checks required fields
  - Validates field values against section configuration
  - Returns validation warnings for optional fields
- **Dependencies**: Prisma

### Personal Data & Document Services

#### 2.6 `personalDataService.ts`

- **Purpose**: Personal/admission data management
- **Key Methods**:
  - `fetchUserRegistrationData(userId)` - Gets registration data
  - `fetchPersonalData(userId)` - Gets personal information
  - `updatePersonalData(userId, updateData)` - Updates personal data
  - `lockPersonalData(userId)` - Locks personal data entry
  - `getPersonalDataLockStatus(userId)` - Checks lock status
- **Supported Fields**: NIK, full name, birth place, date of birth, gender, parents' names, contact info, education background, etc.

#### 2.7 `pdfService.ts`

- **Purpose**: PDF generation for documents and certificates
- **Key Methods**:
  - `generateParticipantPdf(userId, overrideData)` - Generates participant certificate PDF
- **PDF Library**: PDFkit
- **Output**: Files stored in `/uploads/pdfs/` directory
- **Dependencies**: PDFkit, fs

### Payment Services

#### 2.8 `paymentService.ts`

- **Purpose**: Payment proof management and payment status tracking
- **Key Methods**:
  - `uploadPaymentProof(billName, userId, fileMetadata)` - Records payment proof
  - `getPaymentStatusByAdmissionPath(billName, userId, admissionPathId)` - Gets payment status
- **Payment Statuses**: UNPAID, PENDING_VERIFICATION, VERIFIED
- **Business Logic**:
  - Validates bill belongs to user
  - Prevents re-submission of verified payments
  - Updates bill status to PENDING_VERIFICATION on proof upload
- **Dependencies**: `paymentRepository`, PaymentStatus enum

#### 2.9 `adminPaymentService.ts`

- **Purpose**: Admin payment management and verification
- **Key Methods**:
  - `getAllPayments(filters)` - Lists all payments with optional filters
  - `getPaymentById(paymentId)` - Gets specific payment details
  - `confirmPayment(paymentId, adminId)` - Admin confirms payment (transitions to VERIFIED)
- **Dependencies**: `paymentRepository`

### Admin Services

#### 2.10 `adminLockService.ts`

- **Purpose**: Admin control over registration submission locks
- **Key Methods**:
  - `lockRegistrations(ids, currentUser)` - Locks multiple registrations to finalize
- **Business Logic**:
  - Validates admin role
  - Prevents further edits to locked registrations
  - Used before validation/final submission

#### 2.11 `adminUnlockService.ts`

- **Purpose**: Admin unlock functionality for locked data
- **Key Methods**:
  - `unlockRegistration(userId)` - Unlocks student registration for editing
  - `unlockPersonalData(userId)` - Unlocks student's personal data
- **Use Cases**: Reverting locks due to student requests or admin errors

#### 2.12 `adminRegistrationResultService.ts`

- **Purpose**: Admin setting of registration outcomes
- **Key Methods**:
  - `updateRegistrationResult(registrationId, isAccepted, currentUser)` - Sets accepted/rejected status
- **Business Logic**:
  - Registration must be locked before setting result
  - Sets status to PASSED if accepted, FAILED if rejected
  - Admin role required
- **Dependencies**: `registrationRepository`

#### 2.13 `adminFeedbackService.ts`

- **Purpose**: Admin feedback on rejected registrations
- **Key Methods**:
  - `provideFeedback(registrationId, feedback, userEmail)` - Adds feedback to registration
- **Business Logic**:
  - Extracts admin name from email
  - Updates registration status to FAILED when providing feedback
  - Stores feedback in latest RegistrationData record
- **Dependencies**: `registrationRepository`

#### 2.14 `adminRegistrationConfigService.ts`

- **Purpose**: Configuration of registration fields visibility and requirements
- **Key Methods**:
  - `getFullConfig()` - Gets current registration configuration
  - `multiUpdateVisibility(updates)` - Bulk update field/section visibility
  - `bulkUpdateFieldRequired(fields)` - Bulk update required status
- **Configurable Items**: Field visibility, field requirements

#### 2.15 `adminPersonalDataService.ts`

- **Purpose**: Admin view of personal data
- **Key Methods**:
  - `getPersonalDataById(personalDataId)` - Retrieves personal data for admin review
- **Dependencies**: `personalDataRepository`, `personalDataMapper`

### Validation & Configuration Services

#### 2.16 `validationService.ts`

- **Purpose**: Registration validation and status transitions
- **Key Methods**:
  - `validateRegistrations(ids)` - Validates one or more registrations
- **Validation Rules**:
  - Must be locked to be validated
  - Cannot validate already-passed registrations
  - Sets status to PASSED when valid
- **Return**: Lists validated, failed registrations with failure reasons
- **Dependencies**: `registrationRepository`

#### 2.17 `studentRegistrationResultService.ts`

- **Purpose**: Read-only result retrieval for students
- **Key Methods**:
  - `getRegistrationResult(userId)` - Gets student's registration result
- **Dependencies**: `registrationRepository`

### Admission Path Service

#### 2.18 `admissionPathService.ts`

- **Purpose**: Admission path selection and management
- **Key Methods**:
  - `getActiveAdmissionPaths()` - Lists active admission paths
  - `selectAdmissionPath(userId, admissionPathId)` - Student selects admission path
  - `getSelectedAdmissionPath(userId)` - Gets student's selected path
  - `getAllAdmissionPaths(skip, take)` - Admin lists all paths (paginated)
- **Business Logic**:
  - Path must be ACTIVE and within date range to be selectable
  - Creates UserAdmissionHistory record and Registration record
  - Only one path per user allowed
- **Dependencies**: `admissionPathRepository`, `registrationRepository`

### File Management Service

#### 2.19 `fileService.ts`

- **Purpose**: File metadata storage and retrieval
- **Key Methods**:
  - `saveFileMetadata(fileData)` - Records file in database
  - `getFileMetadata(fileId)` - Retrieves file information
  - `getMultipleFiles(fileIds)` - Batch retrieve files
  - `deleteFileMetadata(fileId)` - Removes file record
  - `getFilesByUser(userId)` - Lists user's uploads
- **Storage**: PostgreSQL database (metadata), disk storage (actual files)
- **Tracked Info**: original filename, name, MIME type, size, path, uploader, document type

### Security Services

#### 2.20 `captchaService.ts`

- **Purpose**: CAPTCHA verification for bot prevention
- **Key Methods**:
  - `verifyToken(token)` - Verifies Cloudflare Turnstile token
- **Integration**: Cloudflare Turnstile (web component)
- **Test Mode**: Can be disabled via IS_TEST_MODE environment variable

---

## 3. ROUTES OVERVIEW

### Route Structure

```
POST   /auth/request-verification              → Request email verification (public)
POST   /auth/verify-code                        → Verify email code (public)
POST   /auth/register                           → Register new user (public)
POST   /auth/login                              → Login (public)
POST   /auth/request-student-verification      → Request student upgrade (JWT)
POST   /auth/verify-student                     → Verify student upgrade (JWT)
POST   /auth/upgrade-to-student                 → Complete student upgrade (JWT)
POST   /auth/student-registration/section/:sectionId  → Save registration section (JWT)
GET    /auth/student-registration/data         → Get student registration (JWT)
GET    /auth/student-registration/result       → Get registration result (JWT)

GET    /auth/profile                            → Get user profile (JWT)
GET    /auth/student-only                       → Test student access (JWT + student role)
GET    /auth/lecturer-only                      → Test lecturer access (JWT + lecturer role)
GET    /auth/student-or-lecturer                → Test dual access (JWT + role)
POST   /auth/refresh-token                      → Refresh JWT token (JWT)

GET    /auth/registration/sections              → List registration sections (JWT)
GET    /auth/registration/section/:sectionId    → Get section details (JWT)
GET    /auth/registration/formatted-data        → Get formatted registration (JWT)
POST   /auth/registration/section/:sectionId/subsection/:subsectionId/save  → Save subsection (JWT)
POST   /auth/registration/section/:sectionId/subsection/name/:subsectionName/save  → Save by name (JWT)
POST   /auth/registration/section/:sectionId/save  → Save section (JWT)

GET    /user/profile                            → Get user profile (JWT)
PUT    /user/phone                              → Update phone number (JWT)
POST   /user/profile-picture                    → Upload profile picture (JWT)
GET    /user/profile-picture                    → Download profile picture (JWT)
DELETE /user/profile-picture                    → Delete profile picture (JWT)

GET    /admissiondata/locked                    → Check if locked (JWT)
GET    /admissiondata/:type                     → Get personal data by type (JWT)
PUT    /admissiondata/lock                      → Lock personal data (JWT)
PUT    /admissiondata/:type                     → Update personal data (JWT, multipart)
POST   /admissiondata/generate-pdf              → Generate participant PDF (JWT)

/api/files/*                                    → File management routes (JWT)

/admin/*                                        → Admin routes (JWT + admin role)
  GET    /registrations                         → List registrations (paginated, filterable)
  GET    /registrations/:id                     → Get registration details
  POST   /registrations/validate                → Validate registrations
  POST   /lock                                  → Lock registrations
  PUT    /:userId/unlock-registration           → Unlock registration
  PUT    /:userId/unlock-personal-data          → Unlock personal data
  PATCH  /:id/result                            → Set registration result
  GET    /config                                → Get registration config
  PATCH  /visibility                            → Update field visibility
  PATCH  /fields/required                       → Update required status

/admission-paths/*                              → Admission path routes
  GET    /active                                → List active paths (public)
  POST   /select                                → Select path (JWT)
  GET    /selected                              → Get selected path (JWT)
  GET    /                                      → List all paths (JWT + admin)
```

---

## 4. MIDDLEWARE COMPONENTS

### 4.1 `auth.ts` - Authentication Middleware

- **Purpose**: JWT authentication and registration helper functions
- **Key Components**:
  - `authenticateJWT(req, res, next)` - ⭐ Main JWT middleware
    - Extracts token from Authorization header (Bearer scheme)
    - Verifies JWT signature using `process.env.BETTER_AUTH_SECRET`
    - Retrieves fresh user data from database
    - Checks `recordStatus === 'active'`
    - Attaches user to `req.user` and token payload to `req.token`
    - Returns 401 for invalid/expired tokens
  - `requireRole(...allowedRoles)` - Role-based authorization (not heavily used, see roleAuth.ts instead)
  - `register(email, password, role, verificationCode, userData)` - User creation helper
  - `login(email, password)` - Authentication helper
- **JWT Configuration**:
  - Secret: `process.env.BETTER_AUTH_SECRET`
  - Expiration: 24 hours
  - Payload: `{ userId, email, role, recordStatus }`

### 4.2 `roleAuth.ts` - Role-Based Authorization

- **Purpose**: Role-specific access control
- **Key Components**:
  - `requireAdmin(req, res, next)` - Ensures user role is 'admin'
  - Similar functions would be for `requireStudent()`, `requireLecturer()`
- **Error Handling**: Returns 401 if not authenticated, 403 if insufficient role

### 4.3 `errorHandler.ts` - Error Management

- **Purpose**: Centralized error handling and async wrapper
- **Key Components**:
  - `AppError` class - Custom error with status code
  - `errorHandler(err, req, res, next)` - Global error handler
    - Returns different messages for operational vs unknown errors
    - Includes stack trace in development
  - `asyncHandler(fn)` - ⭐ Wraps async route handlers
    - Catches Promise rejections
    - Passes errors to next(error) for centralized handling
    - Prevents unhandled promise rejection crashes

### 4.4 `validation.ts` - Input Validation Middleware

- **Purpose**: Query parameter validation
- **Key Components**:
  - `validatePagination(req, res, next)` - Validates pagination params
    - `skip`: must be non-negative integer (default 0)
    - `take`: must be 1-100 (default 10)
    - Returns 400 on invalid input
  - `validateRegistrationFilters(req, res, next)` - Parses filter query params
    - `status`: registration status filter
    - `programChoice1Faculty`: faculty filter
    - Stores parsed values in `req.filters`

### 4.5 `emailVerification.ts` - Email Verification Helpers

- **Purpose**: Email verification workflow functions
- **Key Components**:
  - `requestEmailVerification(email)` - Initiates verification
    - Checks email not already registered
    - Generates 6-digit verification code
    - Sets 15-minute expiration
    - Stores in PendingRegistration table
    - Logs code in development
  - `verifyEmailCode(email, code)` - Validates verification code
    - Checks code matches and not expired
    - Marks as verified
    - Cleans up pending registration after successful registration

### 4.6 `fileUpload.ts` - File Upload Configuration

- **Purpose**: Multer configuration for file uploads
- **Configuration**:
  - Disk storage: `/uploads` directory
  - Filename format: `{original-name}-{timestamp}.{ext}`
  - Created in multiple controllers for specific file types

### 4.7 `upload.ts` - General File Upload Middleware

- **Purpose**: Multer instance for general file uploads
- **Configuration**: Same as fileUpload.ts, used across controllers

---

## 5. PRISMA SCHEMA - DATA MODELS

### Core User Models

#### User

- **Purpose**: Base user account entity
- **Fields**:
  - `id` (Int, PK)
  - `email` (String, unique)
  - `password` (String, hashed)
  - `role` (String) - guest | student | lecturer | admin | calon_mahasiswa
  - `profilePicture` (String?, path)
  - `emailToken` (Int?, for verification)
  - `recordStatus` (String) - active | inactive
  - `createdAt`, `updatedAt` (DateTime)
  - `createdBy`, `updatedBy` (Int?, FK User)
- **Relations**: Student, Lecturer, Registration, RegistrationData, Bill, Message, FileMetadata, etc.

#### Lecturer

- **Purpose**: Lecturer/instructor profile
- **Fields**: nip, nik, fullName, phoneNumber, faculty, course, academics, status
- **Relations**: User, Class, Grade

#### Student

- **Purpose**: Student enrollment record
- **Fields**: studentDate (Unix timestamp), studentDataId (FK)
- **Relations**: User, Class, Grade, Attendance

### Registration & Admission Models

#### Registration (Main)

- **Purpose**: Main student registration container
- **Fields**:
  - `id` (Int, PK)
  - `userId` (Int, unique FK)
  - `status` (String) - pending | passed | failed | locked
  - `isLocked` (Boolean) - Prevents data edits
  - `isPersonalDataLocked` (Boolean) - Locks admission data
  - `isValidated` (Boolean)
- **Relations**: User, RegistrationData, UserAdmissionHistory

#### RegistrationData

- **Purpose**: Stores all student application form data
- **Fields** (100+ fields including):
  - **Personal**: fullName, nik, birthPlace, dateOfBirth, gender, motherName, fatherName, guardianName, religion, nationality, maritalStatus
  - **Contact**: phoneNumber, email, address, city, province, postalCode, emergencyContact, whatsappNumber, telegramNumber, lineId
  - **Education**: highSchoolName, graduationYear, major, gpa, schoolName, classType, schoolYearStart, schoolYearEnd
  - **University**: studentId, faculty, program, semester, academicYear
  - **Financial**: tuitionFee, scholarshipType, scholarshipAmount
  - **Documents**: photoFileId, ktpFileId, diplomaFileId, transcriptFileId, certificateFileId, filesSchemaId
  - **Additional**: utbkNumber, nisn, npsn, isDisabled, disabilityDetail, programChoice1/2 Faculty/Major
  - **Admin**: feedback, feedbackBy, checkDisclaimer
- **Relations**: User, Registration

#### RegistrationSection

- **Purpose**: Configuration of registration form sections
- **Fields**: name (unique), isVisible
- **Relations**: RegistrationSubsection, RegistrationFieldConfig

#### RegistrationSubsection

- **Purpose**: Subsections within registration sections
- **Fields**: name, sectionId, isVisible
- **Constraint**: unique(sectionId, name)
- **Relations**: RegistrationSection, RegistrationFieldConfig

#### RegistrationFieldConfig

- **Purpose**: Configuration of individual form fields
- **Fields**:
  - fieldName, displayLabel, isVisible, isRequired
  - subsectionId, sectionId
- **Constraints**: unique(sectionId, fieldName), unique(subsectionId, fieldName)
- **Relations**: RegistrationSection, RegistrationSubsection

#### AdmissionPath

- **Purpose**: Different admission routes/batches
- **Fields**:
  - name, status (ACTIVE | INACTIVE)
  - startDate, endDate (Date range)
  - description, registrationFieldsConfigId
- **Relations**: RegistrationFieldConfig, UserAdmissionHistory

#### UserAdmissionHistory

- **Purpose**: Records which admission path user selected
- **Fields**:
  - admissionPathId, userId, registrationId
  - admissionDate (DateTime)
- **Relations**: AdmissionPath, User, Registration

#### PendingRegistration

- **Purpose**: Temporary record for email-verified-but-not-registered users
- **Fields**:
  - email (unique), verificationCode
  - codeExpiresAt, createdAt, updatedAt
  - isVerified (Boolean)

### Payment Models

#### Bill

- **Purpose**: Container for payment obligations
- **Fields**:
  - id (Int, PK)
  - name (String) - from BillName enum
  - userId (FK), status (String) - from PaymentStatus enum
  - recordStatus, timestamps
- **Relations**: User, Payment

#### Payment

- **Purpose**: Payment proof and transaction record
- **Fields**:
  - id, billId (FK)
  - paymentProofFilePath (String, actual file path)
  - paymentProofFileId (Int?, FK FileMetadata)
  - paymentDate (DateTime)
  - recordStatus, timestamps, createdBy/updatedBy
- **Relations**: Bill, User (creator/updater)

### Academic Models

#### Class

- **Purpose**: Course section
- **Fields**: name, timestamps, createdBy/updatedBy

#### ClassStudent

- **Purpose**: Student enrollment in class (junction table)
- **Relations**: Class, Student

#### ClassLecturer

- **Purpose**: Lecturer assignment to class (junction table)
- **Relations**: Class, Lecturer

#### Attendance

- **Purpose**: Student attendance record
- **Fields**: studentId, classId, presenseDate, timestamps, createdBy/updatedBy

#### Grade

- **Purpose**: Student grade in course
- **Fields**: gradeLetter, gradePoint, studentId, lecturerId, classId, timestamps

### Communication Models

#### Message

- **Purpose**: Message/notification sent by user
- **Fields**: senderId, messageText, timestamps, createdBy/updatedBy

#### MessageRecipient

- **Purpose**: Message recipient (junction table)
- **Fields**: messageId, receiverId

### Organizational Models

#### Faculty

- **Purpose**: University faculty/college
- **Fields**: name
- **Relations**: Major

#### Major

- **Purpose**: Academic program/major
- **Fields**: name, facultyId

### File Management Model

#### FileMetadata

- **Purpose**: Stores metadata for uploaded files
- **Fields**:
  - originalName, filename (unique), mimetype, size
  - path (file system path)
  - uploadedBy (FK User), documentType, description
  - timestamps
- **Relations**: User (uploader)

---

## 6. AUTHENTICATION FLOW

### Complete Authentication Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│ PHASE 1: EMAIL VERIFICATION                                      │
└─────────────────────────────────────────────────────────────────┘

1. POST /auth/request-verification
   ├─ Input: { email, [captchaToken] }
   ├─ Validate captcha if provided (Cloudflare Turnstile)
   ├─ Check email not already registered
   ├─ Generate 6-digit verification code
   ├─ Save to PendingRegistration table with 15-min expiry
   └─ Email code to user (or log in development)

2. POST /auth/verify-code
   ├─ Input: { email, code }
   ├─ Retrieve PendingRegistration record
   ├─ Validate code not expired
   ├─ Validate code matches
   ├─ Mark email as verified
   └─ Return: { success: true, message: "verified" }

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 2: USER REGISTRATION                                       │
└─────────────────────────────────────────────────────────────────┘

3. POST /auth/register (after email verified)
   ├─ Input: { email, password, admissionPathId, [captchaToken], [userData] }
   ├─ Validate captcha if provided
   ├─ Check email still not registered
   ├─ Hash password with bcrypt (10 rounds)
   ├─ Create User record (role='guest' by default)
   ├─ Create Registration record (status='pending')
   ├─ Create RegistrationData record with provided userData
   ├─ If role='student': Create Student record
   ├─ If role='guest': Create Bill for registration payment
   ├─ Delete PendingRegistration record
   └─ Return: { user (no password), message: "success" }

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 3: LOGIN & JWT ISSUANCE                                    │
└─────────────────────────────────────────────────────────────────┘

4. POST /auth/login
   ├─ Input: { email, password, [captchaToken] }
   ├─ Validate captcha if provided
   ├─ Fetch User by email
   ├─ Compare password with bcrypt
   ├─ Check recordStatus === 'active'
   ├─ Create JWT token with payload:
   │  {
   │    userId: Int,
   │    email: String,
   │    role: String,
   │    recordStatus: String
   │  }
   ├─ Token expires in 24 hours
   └─ Return:
      {
        user: { id, email, role, recordStatus, ... },
        token: "eyJhbGc...",
        expiresIn: "24h",
        expiresAt: "2025-04-16T...",
        tokenValidFor: "24 hours",
        message: "Login successful"
      }

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 4: JWT AUTHENTICATION (All Subsequent Requests)            │
└─────────────────────────────────────────────────────────────────┘

5. All Protected Requests
   ├─ Include header: Authorization: Bearer {token}
   └─ authenticateJWT middleware:
      ├─ Extract token from Authorization header
      ├─ Verify JWT signature with BETTER_AUTH_SECRET
      ├─ Decode token and extract userId
      ├─ Fetch fresh User data from database
      ├─ Check recordStatus === 'active'
      ├─ Attach user to req.user
      └─ Allow request to proceed or return 401

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 5: STUDENT ROLE UPGRADE                                    │
└─────────────────────────────────────────────────────────────────┘

6. POST /auth/request-student-verification (Authenticated)
   ├─ Input: { [verificationCode] }
   └─ Initiates student role upgrade process

7. POST /auth/verify-student (Authenticated)
   ├─ Input: { code }
   └─ Verifies student verification code

8. POST /auth/upgrade-to-student (Authenticated)
   ├─ Changes user role from 'guest' to 'student'
   └─ Creates Student record if not exists

┌─────────────────────────────────────────────────────────────────┐
│ PHASE 6: TOKEN REFRESH                                           │
└─────────────────────────────────────────────────────────────────┘

9. POST /auth/refresh-token (Authenticated)
   ├─ Input: Current JWT token in header
   └─ Returns new JWT token with refreshed 24-hour expiration
```

### JWT Token Details

- **Algorithm**: HS256 (HMAC SHA-256)
- **Secret**: `process.env.BETTER_AUTH_SECRET`
- **Expiration**: 24 hours
- **User Validation**: Fresh user data fetched from DB on each request
- **Account Status Check**: Only 'active' users allowed
- **Header Format**: `Authorization: Bearer {token}`

### Security Features

- ✅ CAPTCHA verification (optional Cloudflare Turnstile)
- ✅ Email verification before registration
- ✅ Password hashing with bcrypt (salt rounds: 10)
- ✅ JWT token expiration (24 hours)
- ✅ Role-based access control (admin, student, lecturer, guest)
- ✅ Record status checking (active/inactive accounts)
- ✅ Request user data on each authenticated request (prevents stale data)

---

## 7. KEY DATA FLOW PATTERNS

### 7.1 Registration Submission Flow

```
Student User
    │
    ├─→ GET /auth/registration/sections
    │   ├─ registrationSectionService.getAllSections()
    │   └─ Return: Visible sections with fields & subsections
    │
    ├─→ POST /auth/registration/section/:sectionId/subsection/:subsectionId/save
    │   ├─ registrationSectionService.saveSubsectionData()
    │   │  ├─ Validate required fields
    │   │  ├─ Update RegistrationData table
    │   │  └─ Return validation results
    │   └─ Repeat for each subsection
    │
    ├─→ Repeat for all sections until complete
    │
    └─→ PUT /admissiondata/lock
        ├─ personalDataService.lockPersonalData()
        ├─ Set isPersonalDataLocked = true
        └─ Trigger admin notification
```

### 7.2 Payment Verification Flow

```
Student User
    │
    ├─→ Upload payment proof
    │   └─ POST /api/files/upload
    │       ├─ fileService.saveFileMetadata()
    │       └─ File stored in /uploads/
    │
    ├─→ Link proof to payment
    │   └─ POST /auth/payment (hypothetical)
    │       ├─ paymentService.uploadPaymentProof()
    │       ├─ Create Payment record
    │       ├─ Update Bill status → PENDING_VERIFICATION
    │       └─ Notify admin
    │
    └─→ Admin reviews payment
        ├─ Admin views payment in admin panel
        ├─ POST /admin/payment/:id/confirm
        ├─ adminPaymentService.confirmPayment()
        ├─ Update Bill status → VERIFIED
        └─ Student receives confirmation
```

### 7.3 Registration Validation Flow (Admin)

```
Admin User
    │
    ├─→ GET /admin/registrations
    │   ├─ registrationService.getStudentRegistrations()
    │   │  ├─ Apply pagination (skip, take)
    │   │  ├─ Apply filters (status, faculty)
    │   │  └─ Return paginated list
    │   └─ Display registrations in admin dashboard
    │
    ├─→ Review individual registration
    │   └─ GET /admin/registrations/:id
    │       ├─ registrationService.getStudentRegistrationById()
    │       └─ Display all student data
    │
    ├─→ Lock registration for finalization
    │   └─ POST /admin/lock
    │       ├─ adminLockService.lockRegistrations()
    │       ├─ Set isLocked = true
    │       └─ Prevent further edits
    │
    ├─→ Validate registration
    │   └─ POST /admin/registrations/validate
    │       ├─ validationService.validateRegistrations()
    │       ├─ Check all required fields completed
    │       ├─ Check payment verified
    │       ├─ Set status = PASSED
    │       └─ Notify student
    │
    ├─→ Or provide feedback on rejection
    │   └─ POST /admin/registration/:id/feedback (hypothetical)
    │       ├─ adminFeedbackService.provideFeedback()
    │       ├─ Set status = FAILED
    │       ├─ Add admin feedback to RegistrationData
    │       └─ Notify student
    │
    └─→ Set final result
        └─ PATCH /admin/:id/result
            ├─ adminRegistrationResultService.updateRegistrationResult()
            ├─ Set isAccepted = true/false
            ├─ Set status = PASSED/FAILED
            └─ Generate acceptance/rejection letter (hypothetical)
```

### 7.4 File Upload & Management Flow

```
User
    │
    ├─→ POST /user/profile-picture
    │   ├─ Multer middleware parses multipart/form-data
    │   ├─ File saved to /uploads/
    │   ├─ fileService.saveFileMetadata()
    │   ├─ FileMetadata record created
    │   └─ Update User.profilePicture path
    │
    ├─→ GET /user/profile-picture
    │   ├─ fileService.getFileMetadata(fileId)
    │   └─ Return file as download
    │
    ├─→ PUT /admissiondata/:type
    │   ├─ Multer handles multiple fields (kk_file, ktp_file)
    │   ├─ Each file saved and metadata stored
    │   ├─ RegistrationData.ktpFileId & photoFileId updated
    │   └─ personalDataService.updatePersonalData()
    │
    └─→ POST /admin/payment/:id/confirm
        ├─ Retrieve payment proof file via paymentProofFileId
        ├─ Admin can download for verification
        └─ Update Bill status → VERIFIED
```

### 7.5 Admission Path Selection Flow

```
Student
    │
    ├─→ GET /admission-paths/active
    │   ├─ admissionPathService.getActiveAdmissionPaths()
    │   └─ Display available admission batches
    │
    ├─→ POST /admission-paths/select
    │   ├─ Input: { admissionPathId }
    │   ├─ admissionPathService.selectAdmissionPath()
    │   ├─ Validate path is ACTIVE and within date range
    │   ├─ Get or create Registration for user
    │   ├─ Create UserAdmissionHistory record
    │   ├─ Create Bill for admission payment (if guest)
    │   └─ Return: { admissionPathId, name, registrationId }
    │
    └─→ GET /admission-paths/selected
        ├─ admissionPathService.getSelectedAdmissionPath()
        └─ Display selected path details & status
```

### 7.6 Configuration Management Flow (Admin)

```
Admin User
    │
    ├─→ GET /admin/config
    │   ├─ adminRegistrationConfigService.getFullConfig()
    │   └─ Display all sections, subsections, fields (with visibility/required flags)
    │
    ├─→ PATCH /admin/visibility
    │   ├─ Input: [{ sectionId, isVisible }, { fieldId, isVisible }, ...]
    │   ├─ adminRegistrationConfigService.multiUpdateVisibility()
    │   ├─ Update RegistrationSection and RegistrationFieldConfig
    │   └─ Changes apply to all future students
    │
    └─→ PATCH /admin/fields/required
        ├─ Input: [{ id, isRequired }, ...]
        ├─ adminRegistrationConfigService.bulkUpdateFieldRequired()
        ├─ Update RegistrationFieldConfig.isRequired
        └─ Changes apply to ongoing registrations
```

### 7.7 Error Handling Flow

```
Any Endpoint
    │
    └─→ Throw Error or Promise Rejection
        │
        ├─ If wrapped in asyncHandler():
        │  └─ Caught and passed to next(error)
        │
        └─ Global Error Handler (errorHandler middleware):
           ├─ Check if AppError (operational)
           ├─ Return appropriate status code
           ├─ Include stack trace in development
           └─ Return: { error: "name", message: "...", [stack] }
```

---

## 8. TECHNICAL ARCHITECTURE

### Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js 4.x
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: Prisma 5.x
- **Authentication**: JWT + bcrypt
- **File Storage**: Local disk (PostgreSQL for metadata)
- **Email**: Nodemailer (SMTP/Ethereal)
- **File Upload**: Multer
- **PDF Generation**: PDFKit
- **CAPTCHA**: Cloudflare Turnstile
- **API Documentation**: Swagger/OpenAPI 3.0

### Project Structure

```
/workspace/
├─ src/
│  ├─ controller/           # HTTP route handlers
│  ├─ services/             # Business logic
│  ├─ repositories/         # Data access layer
│  ├─ middleware/           # Express middleware
│  ├─ dto/                  # Data mappers (entity → DTO)
│  ├─ models/               # TypeScript types
│  ├─ utils/                # Utilities (prisma, mongodb, validation)
│  ├─ enums/                # Constants (BillName, PaymentStatus)
│  ├─ types/                # TypeScript interfaces
│  ├─ routes.ts             # Route definitions
│  └─ index.ts              # Express app setup
├─ prisma/
│  ├─ schema.prisma         # Prisma schema
│  └─ migrations/           # Database migrations
├─ uploads/                 # File storage
│  ├─ pdfs/                 # Generated PDFs
│  └─ payments/             # Payment proofs
├─ generated/prisma/        # Prisma Client (auto-generated)
└─ __tests__/               # Test files
```

### Data Flow Architecture

```
┌──────────────────────────────────────────────────────┐
│ Client (Frontend Application)                         │
└────────────┬─────────────────────────────────────────┘
             │ HTTP/REST + JWT Token
             ↓
┌──────────────────────────────────────────────────────┐
│ Express Router (routes.ts)                           │
├──────────────────────────────────────────────────────┤
│ - Route → Controller mapping                         │
│ - Middleware chain (auth, validation, error)         │
└────────────┬─────────────────────────────────────────┘
             ↓
┌──────────────────────────────────────────────────────┐
│ Middleware (Sequential Processing)                   │
├──────────────────────────────────────────────────────┤
│ 1. authenticateJWT (if required)                     │
│ 2. requireAdmin (if admin route)                     │
│ 3. validatePagination / validateRegistrationFilters  │
│ 4. asyncHandler (error wrapper)                      │
└────────────┬─────────────────────────────────────────┘
             ↓
┌──────────────────────────────────────────────────────┐
│ Controller (HTTP handler layer)                      │
├──────────────────────────────────────────────────────┤
│ - Extract request params/body                        │
│ - Call service methods                               │
│ - Map response with DTO                              │
│ - Return HTTP response                               │
└────────────┬─────────────────────────────────────────┘
             ↓
┌──────────────────────────────────────────────────────┐
│ Service (Business Logic layer)                       │
├──────────────────────────────────────────────────────┤
│ - Input validation                                   │
│ - Call repository/Prisma methods                     │
│ - Orchestrate workflows                              │
│ - Enforce business rules                             │
│ - Return data or throw errors                        │
└────────────┬─────────────────────────────────────────┘
             ↓
┌──────────────────────────────────────────────────────┐
│ Repository/Prisma (Data Access layer)                │
├──────────────────────────────────────────────────────┤
│ - Prisma queries / raw queries                       │
│ - Transaction management                             │
│ - Query optimization                                 │
│ - Return database entities                           │
└────────────┬─────────────────────────────────────────┘
             ↓
┌──────────────────────────────────────────────────────┐
│ PostgreSQL Database                                  │
├──────────────────────────────────────────────────────┤
│ - User, Registration, RegistrationData              │
│ - Payment, Bill, FileMetadata                        │
│ - Academic (Student, Lecturer, Class, Grade)        │
│ - Communication, Admin config tables                 │
└──────────────────────────────────────────────────────┘
```

---

## 9. COMMON PATTERNS & CONVENTIONS

### Error Handling

- **AppError**: Custom error class with status code
- **asyncHandler**: Wraps all route handlers to catch errors
- **Global error middleware**: Centralized error response formatting
- **HTTP Status Codes**: 400 (bad request), 401 (unauthorized), 403 (forbidden), 404 (not found), 500 (server error)

### Response Format

```typescript
// Success response
{
  success: true,
  message: "Operation completed",
  data: { /* result */ }
}

// Error response
{
  error: "ErrorName",
  message: "Human-readable error message",
  [stack]: "stack trace (development only)"
}
```

### Database Patterns

- **Soft Deletes**: recordStatus field (active/inactive)
- **Audit Trail**: createdAt, updatedAt, createdBy, updatedBy on all entities
- **Relationships**: Foreign keys with User table for audit
- **Unique Constraints**: Email, sectionId+fieldName combinations

### API Patterns

- **Pagination**: skip (starting index), take (count) query params
- **Filtering**: Query params for status, faculty filters
- **Authentication Header**: `Authorization: Bearer {jwt_token}`
- **File Upload**: multipart/form-data with multer (profile picture, documents, payments)
- **REST Conventions**: GET (read), POST (create), PUT/PATCH (update), DELETE (remove)

### Security Patterns

- **JWT Expiration**: 24 hours
- **Password Hashing**: bcrypt with 10 salt rounds
- **Email Verification**: 6-digit code, 15-minute expiration
- **Role-Based Access**: admin, student, lecturer, guest, calon_mahasiswa
- **Account Status**: recordStatus field prevents access to inactive accounts

---

## 10. INTEGRATION POINTS & DEPENDENCIES

### External Services

- **Cloudflare Turnstile**: CAPTCHA verification (https://challenges.cloudflare.com/turnstile/v0/siteverify)
- **SMTP Service**: Email delivery (Nodemailer configured with environment SMTP credentials)
- **MongoDB** (referenced but usage appears limited): File storage model

### Environment Variables Required

```env
# Database
DATABASE_URL=postgresql://...

# JWT
BETTER_AUTH_SECRET=your-secret-key

# Email/SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=app-password
SMTP_SECURE=true
FROM_EMAIL=noreply@example.com

# CAPTCHA
CLOUDFLARE_TURNSTILE_SECRET_KEY=your-secret-key
IS_TEST_MODE=false (optional, for testing without CAPTCHA)

# Bcrypt
BCRYPT_SALT_ROUNDS=10

# App
PORT=3000
NODE_ENV=development
```

---

## 11. KEY WORKFLOWS (End-to-End)

### New Student Registration Workflow

1. **User clicks "Register"** → Frontend calls `POST /auth/request-verification`
2. **Email verification** → User receives 6-digit code
3. **User verifies email** → Frontend calls `POST /auth/verify-code`
4. **User completes registration** → `POST /auth/register` with email, password, etc.
5. **Login** → `POST /auth/login` returns JWT token
6. **Select admission path** → `POST /admission-paths/select`
7. **Fill registration form** → Multiple `POST` requests to save sections/subsections
8. **Lock personal data** → `PUT /admissiondata/lock` finalizes submission
9. **Upload payment proof** → `POST /api/files/upload` + link to bill
10. **Admin approves** → Admin validates, accepts/rejects registration
11. **Receive result** → Student views result via `GET /auth/student-registration/result`

### Admin Registration Review Workflow

1. **Login as admin** → `POST /auth/login` with admin account
2. **View registrations** → `GET /admin/registrations` (paginated list)
3. **Select registration** → `GET /admin/registrations/:id`
4. **Review all data** → View personal info, documents, payment status
5. **Provide feedback (optional)** → Add feedback if rejection needed
6. **Lock registration** → `POST /admin/lock` to finalize
7. **Validate** → `POST /admin/registrations/validate`
8. **Set result** → `PATCH /admin/:id/result` with isAccepted=true/false
9. **Notify student** → System sends notification (implied, not in current code)

---

## 12. TESTING & DEVELOPMENT NOTES

### Test Mode Features

- **CAPTCHA**: Can be disabled via `IS_TEST_MODE=true`
- **Email**: Verification codes logged in console (development)
- **Ethereal Email**: Test email service for development

### Common Development Tasks

- **View database**: Prisma Studio (`prisma studio`)
- **Create migration**: `prisma migrate dev --name [name]`
- **Generate Prisma Client**: `prisma generate`
- **Seed database**: `prisma db seed` (requires seed.ts)
- **View logs**: Check `uploads/` directory for PDFs, check console for email codes

### Debugging Tips

- JWT tokens expire after 24 hours (can refresh via `/auth/refresh-token`)
- Students must verify email before registration
- Registration must be locked before admin can validate
- Payment must be verified before final acceptance

---

## SUMMARY

This Student Information System backend provides:

- ✅ Complete user authentication with JWT and email verification
- ✅ Multi-step student registration with form validation
- ✅ Personal data and document management
- ✅ Payment tracking and verification workflow
- ✅ Admin controls for registration validation and results
- ✅ Admission path management for multiple application routes
- ✅ Comprehensive role-based access control
- ✅ File upload and management system
- ✅ PDF generation for certificates
- ✅ Error handling and security best practices

The system is well-structured with clear separation of concerns (controllers → services → repositories → database), comprehensive middleware for authentication and validation, and extensive data modeling for the complete student lifecycle management.
