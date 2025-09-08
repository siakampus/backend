// controllers/authcontrollers.js
const { BetterAuth } = require("betterauth");

// Initialize BetterAuth
const auth = new BetterAuth({
  userSchema: {
    name: { type: "string", required: true },
    email: { type: "string", required: true, unique: true },
    password: { type: "string", required: true },
    studentNumber: { type: "string", required: true, unique: true },
  },
  hashingAlgorithm: "bcrypt",
});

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
 *               - studentNumber
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               studentNumber:
 *                 type: string
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Bad request
 */
async function registerUser(req, res) {
  const { name, email, password, studentNumber } = req.body;

  try {
    const user = await auth.register({ name, email, password, studentNumber });
    res.status(201).json({ message: "User registered successfully", user });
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
    const user = await auth.login({ email, password });
    res.status(200).json({ message: "Login successful", user });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
}

module.exports = {
  registerUser,
  loginUser,
  auth, // export auth instance for middleware reuse if needed
};
