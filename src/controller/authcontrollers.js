import express from 'express';
import { auth, register, login } from '../middleware/auth.js';

const router = express.Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [student, lecturer]
 *                 default: student
 *                 description: User role (defaults to student if not provided)
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Bad request
 */
async function registerUser(req, res) {
  const { name, email, password, role } = req.body;
  try {
    const user = await register({ name, email, password, role });
    res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Unauthorized
 */
async function loginUser(req, res) {
  const { email, password } = req.body;
  try {
    const user = await login({ email, password });
    res.status(200).json({
      message: 'Login successful',
      user,
    });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
}

router.post('/register', registerUser);
router.post('/login', loginUser);

export default router;
