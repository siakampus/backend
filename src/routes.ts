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
  registerUser,
  loginUser,
  requestStudentVerification,
  verifyStudent,
  upgradeToStudent,
} from './controller/loginregistercontrollers.js';

import fileControllerRouter from './controller/fileController.js';

import {
  getProfile,
  studentOnlyRoute,
  lecturerOnlyRoute,
  studentOrLecturerRoute,
  refreshToken,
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

const router: Router = express.Router();

// Authentication routes - Login and registration
router.post('/auth/request-verification', requestVerification);
router.post('/auth/verify-code', verifyCode);
router.post('/auth/register', registerUser);
router.post('/auth/login', loginUser);
router.post(
  '/auth/request-student-verification',
  authenticateJWT,
  requestStudentVerification,
);
router.post('/auth/verify-student', authenticateJWT, verifyStudent);
router.post('/auth/upgrade-to-student', authenticateJWT, upgradeToStudent);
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
router.post('/auth/refresh-token', authenticateJWT, refreshToken);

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
router.put(
  '/admissiondata/:type',
  authenticateJWT,
  upload.fields([
    { name: 'kk_file', maxCount: 1 },
    { name: 'ktp_file', maxCount: 1 },
  ]),
  updatePersonalData,
);
router.post('/admissiondata/generate-pdf', authenticateJWT, generatePdf);

// File upload and management routes
if (fileControllerRouter) {
  router.use('/api/files', fileControllerRouter);
}

// Admin routes
router.use('/admin', adminController);

// Admission path routes
router.use('/admission-paths', admissionPathController);

export default router;
