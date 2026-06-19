import prisma from './prisma.js';

async function migrate() {
  console.log("Starting migration of legacy users to BetterAuth...");
  const legacyUsers = await prisma.user.findMany();
  
  let migratedCount = 0;
  for (const user of legacyUsers) {
    // Check if they already exist in auth_users
    const existingAuthUser = await prisma.authUser.findUnique({
      where: { email: user.email }
    });
    
    if (!existingAuthUser) {
      // BetterAuth uses strings for IDs
      const newAuthUserId = crypto.randomUUID();
      
      await prisma.authUser.create({
        data: {
          id: newAuthUserId,
          email: user.email,
          name: "Migrated User", // fallback if no name
          emailVerified: true,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          accounts: {
            create: {
              id: crypto.randomUUID(),
              accountId: user.email,
              providerId: 'credential',
              password: user.password,
              createdAt: user.createdAt,
              updatedAt: user.updatedAt
            }
          }
        }
      });
      console.log(`Migrated user: ${user.email}`);
      migratedCount++;
    }
  }
  console.log(`Migration complete! Migrated ${migratedCount} users.`);
}

migrate().catch(console.error).finally(() => prisma.$disconnect());
