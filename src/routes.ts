import express, { Router } from 'express';
import {
  authenticateJWT,
  requireStudent,
  requireLecturer,
  requireStudentOrLecturer,
} from './middleware/auth.js';
import upload from './middleware/upload.js';

// Import controller functions
import {
  requestVerification,
  verifyCode,
  requestStudentVerification,
  verifyStudent,
  upgradeToStudent,
  forgotPassword,
  resetPassword,
  saveRegistrationData,
} from './controller/loginregistercontrollers.js';

import fileControllerRouter from './controller/fileController.js';

import {
  getProfile,
  studentOnlyRoute,
  lecturerOnlyRoute,
  studentOrLecturerRoute,
} from './controller/authcontrollers.js';

import {
  getRegistrationSections,
  getRegistrationSectionById,
  getFormattedRegistrationData,
  saveRegistrationSubsection,
  saveRegistrationSubsectionById,
  saveRegistrationSection,
  getStudentRegistrationData,
} from './controller/registrationController.js';

import { getStudentRegistrationResult } from './controller/studentRegistrationResultController.js';

import {
  getPersonalData,
  updatePersonalData,
  lockPersonalData,
  unlockPersonalData,
  generatePdf,
  getPersonalDataLockStatus,
} from './controller/personalDataController.js';

import {
  getUserProfile,
  updatePhoneNumber,
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
} from './controller/userController.js';

// Import controllers that still use router pattern
import adminController from './controller/adminController.js';
import admissionPathController from './controller/admissionPathController.js';
import lecturerManagementController from './controller/lecturerManagementController.js';
import lectureController from './controller/lectureController.js';
import userManagementController from './controller/userManagementController.js';
import assistantLecturerController from './controller/assistantLecturerController.js';
import paymentController from './controller/paymentController.js';
import courseController from './controller/courseController.js';
import assignmentController from './controller/assignmentController.js';
import materialController from './controller/materialController.js';
import chatbotController from './controller/chatbotController.js';
import jurusanController from './controller/jurusanController.js';
import krsController from './controller/krsController.js';
import academicTermController from './controller/academicTermController.js';
import heregistrasiController from './controller/heregistrasiController.js';
import paymentGatewayController from './controller/paymentGatewayController.js';

const router: Router = express.Router();

// ── Authentication ───────────────────────────────────────────────
// Sign-up, sign-in, sign-out, and session are handled by BetterAuth
// at /api/auth/*  (mounted in index.js).
// OTP Verification (Pre-Signup)
router.post('/auth/request-verification', requestVerification);
router.post('/auth/verify-code', verifyCode);
router.post(
  '/auth/request-student-verification',
  authenticateJWT,
  requestStudentVerification,
);
router.post('/auth/verify-student', authenticateJWT, verifyStudent);

// Password Reset and Role Upgrade
router.post('/auth/forgot-password', forgotPassword);
router.post('/auth/reset-password', resetPassword);
router.post('/auth/upgrade-to-student', authenticateJWT, upgradeToStudent);

// Saves the extra registration fields collected by the sign-up form.
// Must be called by the frontend immediately after /api/auth/sign-up/email succeeds.
// Uses the BetterAuth session cookie (set by autoSignIn: true) for auth.
router.post('/auth/save-registration-data', saveRegistrationData);
router.post(
  '/auth/student-registration/section/:sectionId',
  authenticateJWT,
  saveRegistrationSection,
);
router.get(
  '/auth/student-registration/data',
  authenticateJWT,
  getStudentRegistrationData,
);
router.get(
  '/auth/student-registration/result',
  authenticateJWT,
  getStudentRegistrationResult,
);

// Auth profile routes
router.get('/auth/profile', authenticateJWT, getProfile);
router.get(
  '/auth/student-only',
  authenticateJWT,
  requireStudent,
  studentOnlyRoute,
);
router.get(
  '/auth/lecturer-only',
  authenticateJWT,
  requireLecturer,
  lecturerOnlyRoute,
);
router.get(
  '/auth/student-or-lecturer',
  authenticateJWT,
  requireStudentOrLecturer,
  studentOrLecturerRoute,
);


// Registration section routes
router.get(
  '/auth/registration/sections',
  authenticateJWT,
  getRegistrationSections,
);
router.get(
  '/auth/registration/section/:sectionId',
  authenticateJWT,
  getRegistrationSectionById,
);
router.get(
  '/auth/registration/formatted-data',
  authenticateJWT,
  getFormattedRegistrationData,
);
router.post(
  '/auth/registration/section/:sectionId/subsection/:subsectionId/save',
  authenticateJWT,
  saveRegistrationSubsectionById,
);
router.post(
  '/auth/registration/section/:sectionId/subsection/name/:subsectionName/save',
  authenticateJWT,
  saveRegistrationSubsection,
);
router.post(
  '/auth/registration/section/:sectionId/save',
  authenticateJWT,
  saveRegistrationSection,
);

// User profile management routes
router.get('/user/profile', authenticateJWT, getUserProfile);
router.put('/user/phone', authenticateJWT, updatePhoneNumber);

// User bill status route (for admission dashboard)
import userBillController from './controller/userBillController.js';
router.use('/user/bill', authenticateJWT, userBillController);
router.post(
  '/user/profile-picture',
  authenticateJWT,
  upload.single('profilePicture'),
  uploadProfilePicture,
);
router.get('/user/profile-picture', authenticateJWT, getProfilePicture);
router.delete('/user/profile-picture', authenticateJWT, deleteProfilePicture);

// Personal data routes (admission data)
router.get('/admissiondata/locked', authenticateJWT, getPersonalDataLockStatus);
router.get('/admissiondata/:type', authenticateJWT, getPersonalData);
router.put('/admissiondata/lock', authenticateJWT, lockPersonalData);
router.put('/admissiondata/unlock', authenticateJWT, unlockPersonalData);
router.put(
  '/admissiondata/:type',
  authenticateJWT,
  upload.fields([
    { name: 'photo_file', maxCount: 1 },
    { name: 'raport_file', maxCount: 1 },
    { name: 'kk_file', maxCount: 1 },
    { name: 'ijazah_file', maxCount: 1 },
    { name: 'ktp_file', maxCount: 1 },
  ]),
  updatePersonalData,
);
router.post('/admissiondata/generate-pdf', authenticateJWT, generatePdf);

// File upload and management routes
if (fileControllerRouter) {
  router.use('/api/files', fileControllerRouter);
}

// Testing routes (bypass payment for development/testing)
import testingController from './controller/testingController.js';
router.use('/testing', authenticateJWT, testingController);

// Admin routes
router.use('/admin', adminController);

// Admin: Lecturer management
router.use('/admin/lecturers', lecturerManagementController);

// Admin: User management
router.use('/admin/users', userManagementController);

// Admin: Lecture management
router.use('/admin/lectures', lectureController);

// Lecturer: Assistant lecturer assignment
router.use('/lecturer/assistants', assistantLecturerController);

// Admission path routes
router.use('/admission-paths', admissionPathController);

// Payment routes
router.use('/api/payment', paymentGatewayController);
router.use('/api/payment-registration', paymentController);

// Course management (admin/lecturer CRUD + student viewing)
router.use('/courses', courseController);

// Assignment management (admin/lecturer CRUD + student submission)
router.use('/assignments', assignmentController);

// Course material management (admin/lecturer CRUD + student viewing)
router.use('/materials', materialController);

// Jurusan management (Faculty + Major CRUD + public dropdowns)
router.use('/jurusan', jurusanController);

// Chatbot routing (Customer Service, Scheduling, Course summaries)
router.use('/chat', chatbotController);

// KRS — student course registration (GET /krs/my-krs)
router.use('/krs', krsController);

// Academic terms (GET /academic-terms/active, GET /academic-terms)
router.use('/academic-terms', academicTermController);

// Heregistrasi — student re-registration + UKT payment history (GET /heregistrasi/my-history)
router.use('/heregistrasi', heregistrasiController);

// Tugas Akhir — thesis management
import thesisController from './controller/thesisController.js';
import thesisSupervisorController from './controller/thesisSupervisorController.js';
import guidanceLogController from './controller/guidanceLogController.js';
import thesisExamController from './controller/thesisExamController.js';

router.use('/thesis', thesisController);
router.use('/thesis', thesisSupervisorController);
router.use('/thesis', guidanceLogController);
router.use('/thesis', thesisExamController);

export default router;

