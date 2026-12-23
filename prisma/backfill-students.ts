/**
 * One-off script: backfill missing Student records for users already promoted
 * to 'student' role. Run with: npx tsx prisma/backfill-students.ts
 */
import { PrismaClient } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  // Find all users with role='student' who don't have an active student record
  const now = new Date();
  const studentDate = Number(
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0')
  );

  const usersWithoutStudent = await prisma.$queryRaw<
    { id: number }[]
  >`
    SELECT u.id
    FROM users u
    WHERE u.role = 'student'
      AND u.id NOT IN (
        SELECT s.created_by FROM students s WHERE s.record_status = 'active'
      )
  `;

  if (usersWithoutStudent.length === 0) {
    console.log('✅ No missing student records found. All good!');
    return;
  }

  console.log(
    `Found ${usersWithoutStudent.length} user(s) with role=student but no Student record:`,
    usersWithoutStudent.map((u) => u.id),
  );

  let created = 0;
  for (const { id: userId } of usersWithoutStudent) {
    await prisma.student.create({
      data: {
        createdBy: userId,
        updatedBy: userId,
        recordStatus: 'active',
        studentDate,
        studentDataId: userId.toString(),
        userId,
      },
    });
    created++;
    console.log(`  → Created Student for user ${userId}`);
  }

  console.log(`\n✅ Backfilled ${created} student record(s).`);
}

main()
  .catch((err) => {
    console.error('❌ Backfill failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
