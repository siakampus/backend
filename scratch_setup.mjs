import { PrismaClient } from './generated/prisma/index.js';
const p = new PrismaClient();

try {
  // Ensure admin user exists and has admin role
  let u = await p.user.findUnique({ where: { email: 'admin@test.com' } });
  if (!u) {
    u = await p.user.create({
      data: { email: 'admin@test.com', password: '', role: 'admin', recordStatus: 'active' },
    });
    console.log('Created admin user:', u.id);
  } else {
    await p.user.update({ where: { id: u.id }, data: { role: 'admin' } });
    console.log('Updated admin user:', u.id, 'role -> admin');
  }

  // Create a test class
  let cls = await p.class.findFirst({ where: { name: 'Test Class' } });
  if (!cls) {
    cls = await p.class.create({
      data: { name: 'Test Class', recordStatus: 'active', createdBy: u.id, updatedBy: u.id },
    });
  }
  console.log('Class ID:', cls.id, cls.name);

  await p.$disconnect();
} catch (e) {
  console.error(e);
  await p.$disconnect();
  process.exit(1);
}
