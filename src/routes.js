import express from 'express';
import { authenticateJWT } from './middleware/auth.js';

// Import all controllers
import loginRegisterController from './controller/loginregistercontrollers.js';
import authController from './controller/authcontrollers.js';
import registrationController from './controller/registrationController.js';
import personalDataController from './controller/personalDataController.js';
import fileController from './controller/fileController.js';
import adminController from './controller/adminController.js';
import admissionPathController from './controller/admissionPathController.js';

const router = express.Router();

// Auth routes - Login and registration routes
if (loginRegisterController) {
  router.use('/auth', loginRegisterController);
}

// Auth routes - Authentication routes
if (authController) {
  router.use('/auth', authController);
}

// Auth routes - Registration section routes
router.use('/auth/registration', registrationController);

// Admission data routes - All require authentication
router.use('/admissiondata', authenticateJWT, personalDataController);

// File upload and management routes
if (fileController) {
  router.use('/api/files', fileController);
}

// Admin routes
router.use('/admin', adminController);

// Admission path routes
router.use('/admission-paths', admissionPathController);

export default router;
