import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const auth = betterAuth({
  adapter: prismaAdapter(prisma),
  secret: process.env.AUTH_SECRET || "supersecret", // move to .env in production
  emailAndPassword: true, // enable email/password login
  session: true,          // enable session management
  user: {
    fields: {
      first_name: true,
      last_name: true,
    },
  },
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
