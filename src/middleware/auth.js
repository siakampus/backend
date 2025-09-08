// middleware/authMiddleware.js
const { BetterAuth } = require("betterauth");

// Reuse the same BetterAuth instance
const auth = new BetterAuth({
  userSchema: {
    name: { type: "string", required: true },
    email: { type: "string", required: true, unique: true },
    password: { type: "string", required: true },
    studentNumber: { type: "string", required: true, unique: true },
  },
  hashingAlgorithm: "bcrypt",
});

async function authMiddleware(req, res, next) {
  try {
    const token = req.headers["authorization"]?.split(" ")[1]; // Expect "Bearer <token>"
    if (!token) {
      return res.status(401).json({ error: "Unauthorized: No token provided" });
    }

    const user = await auth.verifyToken(token);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized: Invalid token" });
    }

    req.user = user; // Attach user to request
    next();
  } catch (err) {
    res.status(401).json({ error: "Unauthorized: " + err.message });
  }
}

module.exports = authMiddleware;
