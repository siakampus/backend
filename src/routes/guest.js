import express from 'express';
import { registerGuest } from '../controller/guestController.js';

const router = express.Router();

/**
 * @swagger
 * /guest/register:
 *   post:
 *     summary: Register a new guest user
 *     tags: [Guest]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - token
 *               - password
 *               - confirmPassword
 *               - fullName
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address (must match PendingRegistration)
 *               token:
 *                 type: string
 *                 description: Verification code from PendingRegistration.verificationCode
 *               password:
 *                 type: string
 *                 minLength: 8
 *               confirmPassword:
 *                 type: string
 *               nationality:
 *                 type: string
 *               nik:
 *                 type: string
 *               fullName:
 *                 type: string
 *               academicTitle:
 *                 type: string
 *               lastDiplomaName:
 *                 type: string
 *               placeOfBirth:
 *                 type: string
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *               motherName:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               whatsappNumber:
 *                 type: string
 *               telegramNumber:
 *                 type: string
 *               telegramUsername:
 *                 type: string
 *               lineNumber:
 *                 type: string
 *               lineId:
 *                 type: string
 *               checkDisclaimer:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Guest registered successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Invalid email, token, or verification expired/not verified
 *       409:
 *         description: Email already registered
 *       500:
 *         description: Internal server error
 */
router.post('/register', registerGuest);

export default router;
