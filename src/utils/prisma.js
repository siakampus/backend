import { PrismaClient } from '../../generated/prisma/index.js';

// Reuse a single Prisma instance across tests/hot reloads to avoid module linking issues
const globalForPrisma = globalThis;

const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
