# Database Schema – SIA Kampus

This document explains the technical structure and business rationale of the Academic Information System (SIA Kampus) database, derived from the Prisma schema in this repository. It covers user management, admissions and registration, academic operations (classes, attendance, grades), billing and payments, and supporting master data.

- ERD Link: https://app.erdlab.io/designer/schema/1757152748-sia-kampus


## Contents
- 1. Database Overview
- 2. Design Principles
- 3. Entity Documentation
- 4. Relationship Summary
- 5. Module-Based Grouping
- 6. Data Flow (High Level)
- 7. Scalability & Maintainability Notes


## 1. Database Overview

- Purpose
  - Provide a consistent, auditable data backbone for campus operations: user accounts and roles, student lifecycle, lecturer assignment, class management, attendance, grading, admissions and registration tracking, and financial billing/payments.
- Business problems addressed
  - Academic: manage classes ("Class"), lecturers ("Lecturer"), student membership ("ClassStudent"), attendance ("Attendance"), and grades ("Grade").
  - Admission & Registration: record registration status ("Registration"), capture and validate detailed personal/academic data ("RegistrationData"), track which admission path and period a user follows ("AdmissionPath", "UserAdmissionHistory"), and configure dynamic registration forms ("RegistrationSection", "RegistrationSubsection", "RegistrationFieldConfig").
  - Payment & Billing: generate bills per user ("Bill"), track payment submissions and proof files ("Payment"), associate uploaded files ("FileMetadata").
  - User Management & Authorization: core user records ("User"), role field for authorization, audit creators/updaters, message system ("Message", "MessageRecipient").
  - Master Data: faculties and majors ("Faculty", "Major").

The schema favors traceability (created/updated metadata), soft deletion, relational integrity, and modular extensibility.


## 2. Design Principles

- Soft delete with record_status
  - Many tables include `recordStatus` to mark records as active/inactive/deleted without physically removing them. Business rationale: preserve history for audits, avoid breaking foreign keys, allow recovery, and support workflows (e.g., deactivating a grade or attendance record).
- Audit fields: created_at, updated_at, created_by, updated_by
  - `createdAt` and `updatedAt` provide timestamps for lifecycle events. `createdBy` and `updatedBy` reference `users.id` for full accountability of who performed changes. This supports regulatory compliance and operational audits.
- Centrality of users
  - Almost all operational entities ultimately relate back to `users`. Reasons:
    - Authorization: actions are performed by authenticated users; the system must know who did what.
    - Ownership and identity: bills, messages, registrations, uploads, and lecturer profiles are linked to the user who owns or performs actions.
    - Simplifies cross-cutting concerns (notifications, auditing, permissions).
- Many-to-many via pivot tables
  - Relationships such as students-in-classes and lecturers-in-classes use explicit pivot tables (`ClassStudent`, `ClassLecturer`). Benefits:
    - Clear extensibility for additional attributes (e.g., enrollment date, role, score weight) if needed later.
    - Efficient queries and integrity checks.
    - Matches relational best practices for N:N relations.
- Configuration-driven registration form
  - Registration fields are modeled via `RegistrationSection`, `RegistrationSubsection`, and `RegistrationFieldConfig`, enabling dynamic visibility/required rules per admission path without schema changes.


## 3. Entity Documentation

Below are key tables with business purpose, main fields, relationships, and real use cases.

### users (User)
- Business Purpose
  - Core identity store for all actors (students, lecturers, admins). Holds credentials, role, and audit relations.
- Main Fields
  - `email`, `password`, `role` (authorization role); audit fields (`createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `recordStatus`); `emailToken` for email verification flows.
- Relationships
  - Self-referential creator/updater; links to lecturer profile (`Lecturer`), registration (`Registration`), bills (`Bill`), uploaded files (`FileMetadata`), created/updated entities across modules; messaging (sender/recipients).
- Real Use Case
  - An admin user creates a class, updates grades, and sends announcements; a student user owns bills and registration.

### students (Student)
- Business Purpose
  - Represents student records after successful admissions/registration, linked to academic operations.
- Main Fields
  - `studentDate` (cohort/year or internal reference), `studentDataId` (external student profile ID), audit fields, `recordStatus`.
- Relationships
  - Creator/updater (`User`), many `Attendance`, belongs to classes via `ClassStudent`, has `Grade`s.
- Real Use Case
  - A student attends classes and receives grades; admins can update or deactivate the student record without deleting history.

### lecturers (Lecturer)
- Business Purpose
  - Lecturer/instructor profiles derived from a `User`, with academic attributes (faculty, course, academics) and identifiers (NIP, NIK).
- Main Fields
  - `userId` (unique FK to users), `faculty`, `course`, `academics`, audit fields, `recordStatus`.
- Relationships
  - One-to-one with `User`, many-to-many with `Class` via `ClassLecturer`, issues `Grade`s.
- Real Use Case
  - A lecturer is assigned to multiple classes; grades they issue are traceable to their user identity.

### classes (Class)
- Business Purpose
  - A teaching container (course section) where students and lecturers meet; used for attendance and grading.
- Main Fields
  - `name`, audit fields, `recordStatus`.
- Relationships
  - Many-to-many with students (`ClassStudent`) and lecturers (`ClassLecturer`); has `Attendance` and `Grade`.
- Real Use Case
  - Admin creates a class and assigns students and lecturers; attendance and grade entries reference this class.

### class_students (ClassStudent)
- Business Purpose
  - Pivot table to enroll students into classes.
- Main Fields
  - `classId`, `studentId`.
- Relationships
  - Links `Class` and `Student`.
- Real Use Case
  - Enrollment process adds records here; later, attendance and grades refer to the student-class relationship context.

### class_lecturers (ClassLecturer)
- Business Purpose
  - Pivot table to assign lecturers to classes.
- Main Fields
  - `classId`, `lecturerId`.
- Relationships
  - Links `Class` and `Lecturer`.
- Real Use Case
  - Academic admin assigns one or more lecturers to teach a class.

### attendance (Attendance)
- Business Purpose
  - Track student presence per class session/date.
- Main Fields
  - `studentId`, `classId`, `presenseDate`, audit fields, `recordStatus`.
- Relationships
  - References `Student`, `Class`, and audit `User` creator/updater.
- Real Use Case
  - Lecturer records attendance after a session; admins can later audit changes.

### grades (Grade)
- Business Purpose
  - Record academic outcomes per student, class, and lecturer.
- Main Fields
  - `gradeLetter`, `gradePoint`, FKs to student/lecturer/class, audit fields, `recordStatus`.
- Relationships
  - References `Student`, `Lecturer`, `Class`; audit `User` as creator/updater.
- Real Use Case
  - Lecturer assigns final grade; admins update corrections with full audit trail.

### messages (Message) & message_recipients (MessageRecipient)
- Business Purpose
  - Internal messaging/notification system among users.
- Main Fields
  - `senderId`, `messageText`, audit fields, `recordStatus`. Recipients link message to users.
- Relationships
  - Message has many recipients; sender and audit users are `User`.
- Real Use Case
  - Admin broadcasts registration deadlines to selected users.

### bills (Bill)
- Business Purpose
  - Financial obligation records per user (tuition, fees).
- Main Fields
  - `userId`, `name` (bill type), `status` (e.g., pending/paid), audit fields, `recordStatus`.
- Relationships
  - Linked to `User`, with one-to-many `Payment`s; audit via creator/updater.
- Real Use Case
  - System generates tuition bills for a semester; status changes upon successful payment.

### payments (Payment)
- Business Purpose
  - Payment submissions tied to bills, including proof documents.
- Main Fields
  - `billId`, `paymentDate`, `paymentProofFilePath` and optional `paymentProofFileId`, audit fields, `recordStatus`.
- Relationships
  - References `Bill`; audit creator/updater users.
- Real Use Case
  - Student uploads bank transfer proof; finance officer validates and updates the bill status.

### registrations (Registration)
- Business Purpose
  - Registration lifecycle per user, with status and locks.
- Main Fields
  - `userId` (unique), `status`, flags `isLocked`, `isPersonalDataLocked`, `isValidated`.
- Relationships
  - One-to-one with `User`; has many `RegistrationData`; linked to `UserAdmissionHistory`.
- Real Use Case
  - Admission team manages registration status; locks prevent further edits after validation.

### registration_data (RegistrationData)
- Business Purpose
  - Detailed personal, contact, educational, university, financial, and documents data captured during registration.
- Main Fields
  - FKs: `userId` (unique), `registrationId`; extensive fields for biodata, contact, school history, university program selection, financial info, document file IDs, disability info, program choices, disclaimer check; `feedback`, `feedbackBy`; audit fields and `recordStatus`.
- Relationships
  - References `User`, `Registration`, optional audit users `creator`, `updater`, and `feedbackUser`.
- Real Use Case
  - Applicant fills form; admission officer leaves feedback; once validated, personal data can be locked.

### admission_paths (AdmissionPath)
- Business Purpose
  - Admission intake path or period (e.g., regular, special scholarship) with registration form configuration.
- Main Fields
  - `name`, `startDate`, `endDate`, `status`, `description`, `registrationFieldsConfigId` (unique).
- Relationships
  - One-to-one with `RegistrationFieldConfig` (as the configuration root); many `UserAdmissionHistory` records.
- Real Use Case
  - Configure which fields are visible/required for a specific path; track users admitted under that path.

### user_admission_histories (UserAdmissionHistory)
- Business Purpose
  - History of a user moving through admission paths over time.
- Main Fields
  - `admissionPathId`, `admissionDate`, `userId`, `registrationId`.
- Relationships
  - References `AdmissionPath`, `User`, and `Registration`.
- Real Use Case
  - Audit trail for which admission batch a user joined and when.

### registration_sections, registration_subsections, registration_field_configs
- Business Purpose
  - Declarative model of registration form: sections (top-level), subsections, and field configurations.
- Main Fields
  - `RegistrationSection`: `name` (unique), `isVisible`.
  - `RegistrationSubsection`: `name`, `sectionId`, `isVisible`, unique composite `(sectionId, name)`.
  - `RegistrationFieldConfig`: `fieldName`, `displayLabel`, `isVisible`, `isRequired`, `sectionId`, optional `subsectionId`; uniqueness guarantees per section/subsection.
- Relationships
  - Sections have many subsections and field configs; field configs belong to a section and optional subsection; admission path can reference a field config set.
- Real Use Case
  - Admission team toggles required/visible fields without database migrations; different paths use tailored field sets.

### faculties (Faculty) & majors (Major)
- Business Purpose
  - Master data of academic organization.
- Main Fields
  - Faculty `name`; Major `name`, `facultyId`.
- Relationships
  - `Major` belongs to `Faculty`; `Faculty` has many `Major`s.
- Real Use Case
  - Registration and academic modules reference available faculties/majors; can expand to curriculum planning.

### pending_registrations (PendingRegistration)
- Business Purpose
  - Email verification and pre-user registration staging.
- Main Fields
  - `email` (unique), `verificationCode`, `codeExpiresAt`, timestamps, `isVerified`.
- Relationships
  - Standalone; used before full `User` creation.
- Real Use Case
  - A prospective student requests a code; after verifying, they proceed to create a `User` and `Registration`.

### file_metadata (FileMetadata)
- Business Purpose
  - Metadata for uploaded files (e.g., payment proofs, registration documents).
- Main Fields
  - `originalName`, `filename` (unique), `mimetype`, `size`, `path`, `uploadedBy`, `documentType`, `description`, timestamps.
- Relationships
  - Optional link to `User` as uploader.
- Real Use Case
  - Stores document references for payment proof (`Payment.paymentProofFileId`) and registration documents.


## 4. Relationship Summary

- User-centric auditing and ownership
  - Most entities reference `User` for creator/updater and ownership (Bills, Payments, Lecturer profile). Operationally, this allows permissions, reporting by user, and traceable actions.
- Academic core
  - `Class` ←→ `Student` via `ClassStudent` and `Class` ←→ `Lecturer` via `ClassLecturer` establish teaching and enrollment. `Attendance` and `Grade` depend on these associations and tie back to users for audit.
- Admissions flow
  - `User` has a `Registration` with status/locks. `RegistrationData` captures detailed biodata linked to `Registration`. `AdmissionPath` configures form fields (`RegistrationFieldConfig`) and maps users through `UserAdmissionHistory`.
- Finance flow
  - `User` owns `Bill`s; each `Bill` has `Payment`s, optionally with `FileMetadata` evidence.
- Messaging
  - `Message` sent by a `User` to many `MessageRecipient`s (users) for campus communications.

Operational impact: clear separation of concerns enables teams (admissions, academics, finance) to work independently yet cohesively. Auditing guarantees accountability and simplifies compliance.


## 5. Module-Based Grouping

- User & Authorization
  - `User`, `Message`, `MessageRecipient`, `FileMetadata`, `PendingRegistration`.
- Academic
  - `Student`, `Lecturer`, `Class`, `ClassStudent`, `ClassLecturer`, `Attendance`, `Grade`.
- Admission & Registration
  - `Registration`, `RegistrationData`, `AdmissionPath`, `UserAdmissionHistory`, `RegistrationSection`, `RegistrationSubsection`, `RegistrationFieldConfig`.
- Billing & Payment
  - `Bill`, `Payment`.
- Master Data
  - `Faculty`, `Major`.


## 6. Data Flow (High Level)

1. Pendaftaran
   - Calon mahasiswa memulai lewat `PendingRegistration` (verifikasi email), lalu membuat `User` dan `Registration` (status awal). `AdmissionPath` menentukan konfigurasi form.
2. Pengisian Data Registrasi
   - Pengguna melengkapi `RegistrationData`. Admin dapat memberi `feedback` dan mengunci `isPersonalDataLocked` saat valid.
3. Menjadi Mahasiswa
   - Setelah validasi, kampus membuat `Student` terkait identitas pengguna (mapping operasional). Mahasiswa dipetakan ke `Faculty`/`Major` secara bisnis (melalui nilai di `RegistrationData` atau proses terpisah).
4. Kelas dan Kehadiran
   - Admin membuat `Class`, menugaskan `Lecturer` (`ClassLecturer`) dan mendaftarkan `Student` (`ClassStudent`). Kehadiran dicatat di `Attendance`.
5. Penilaian
   - Dosen memberi nilai di `Grade` untuk mahasiswa per kelas, dengan audit pembuat/pembaruan.
6. Penagihan dan Pembayaran
   - Sistem membuat `Bill` untuk `User`. Mahasiswa mengunggah bukti pembayaran (`FileMetadata`) dan membuat `Payment`. Status bill diperbarui (mis. dari pending ke paid).
7. Komunikasi
   - Pengumuman dikirim via `Message` ke `MessageRecipient`.


## 7. Scalability & Maintainability Notes

- Multi-faculty & multi admission path
  - `Faculty`/`Major` as master data scales to many organizational units. `AdmissionPath` plus configurable `RegistrationFieldConfig` allows different cohorts or programs with tailored forms and rules without schema changes.
- Auditing and soft delete
  - `recordStatus` + audit users/timestamps enable safe deactivation and full traceability, supporting high change velocity and regulatory requirements.
- Extensible pivots
  - `ClassStudent` and `ClassLecturer` allow attaching more attributes (e.g., enrollment date, lecturer role, grading weight) without redesign.
- Separation of concerns
  - Distinct modules reduce coupling; services can evolve independently (academic vs. admissions vs. finance).
- Future enhancements
  - Add constraints and enums for statuses (e.g., `Bill.status`, `Registration.status`, `Grade.gradeLetter`).
  - Introduce indexing strategies for high-volume tables (attendance, grades, payments).
  - Add event log/outbox pattern to integrate with external systems (learning platforms, payment gateways).
  - Expand `RegistrationData` document IDs to a dedicated document store service and link via `FileMetadata`.
  - Implement role-based access control (RBAC) over `role` field and per-module permissions.
  - Add reporting/analytics views or materialized views for performance.


---

This schema is designed for clarity, auditability, and modularity. It supports the entire student lifecycle—from admissions to academics and finance—while remaining flexible to future growth and changes in campus operations.
