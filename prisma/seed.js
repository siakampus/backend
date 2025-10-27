import { PrismaClient } from '../generated/prisma/index.js';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  try {
    const adminPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.upsert({
      where: { email: 'admin@sia.com' },
      update: {},
      create: {
        email: 'admin@sia.com',
        password: adminPassword,
        role: 'admin',
        recordStatus: 'active',
      },
    });

    const managerPassword = await bcrypt.hash('manager123', 10);
    await prisma.user.upsert({
      where: { email: 'manager@sia.com' },
      update: {},
      create: {
        email: 'manager@sia.com',
        password: managerPassword,
        role: 'manager',
        recordStatus: 'active',
      },
    });

    const studentPassword = await bcrypt.hash('student123', 10);
    await prisma.user.upsert({
      where: { email: 'student@sia.com' },
      update: {},
      create: {
        email: 'student@sia.com',
        password: studentPassword,
        role: 'student',
        recordStatus: 'active',
      },
    });

    const lecturerPassword = await bcrypt.hash('lecturer123', 10);
    await prisma.user.upsert({
      where: { email: 'lecturer@sia.com' },
      update: {},
      create: {
        email: 'lecturer@sia.com',
        password: lecturerPassword,
        role: 'lecturer',
        recordStatus: 'active',
      },
    });

    // Create sample guest user
    const guestPassword = await bcrypt.hash('guest123', 10);
    const guest = await prisma.user.upsert({
      where: { email: 'guest@sia.com' },
      update: {},
      create: {
        email: 'guest@sia.com',
        password: guestPassword,
        role: 'guest',
        recordStatus: 'active',
      },
    });

    console.log('Seed data created successfully!');
    console.log('Sample accounts:');
    console.log('   Admin: admin@sia.com / admin123');
    console.log('   Manager: manager@sia.com / manager123');
    console.log('   Student: student@sia.com / student123');
    console.log('   Lecturer: lecturer@sia.com / lecturer123');
    console.log('   Guest: guest@sia.com / guest123');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
