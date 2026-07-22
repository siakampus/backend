/**
 * Applies prisma/sql/fix-course-enrollments.sql to the database.
 */
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '../generated/prisma/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

const FIX_STATEMENTS = [
  // 1) Set course creator/updater to the class lecturer (not admin)
  `UPDATE courses c
SET
  created_by = sub.lecturer_user_id,
  updated_by = sub.lecturer_user_id,
  updated_at = NOW()
FROM (
  SELECT DISTINCT ON (c2.id)
    c2.id AS course_id,
    l.user_id AS lecturer_user_id
  FROM courses c2
  JOIN class_lecturers cl ON cl.class_id = c2.class_id
  JOIN lecturers l ON l.id = cl.lecturer_id
  WHERE c2.record_status = 'active'
    AND l.record_status = 'active'
  ORDER BY c2.id, cl.id
) sub
WHERE c.id = sub.course_id
  AND c.record_status = 'active'
  AND c.created_by IS DISTINCT FROM sub.lecturer_user_id`,

  // 2) Backfill class_students from approved KRS items
  `INSERT INTO class_students (class_id, student_id)
SELECT DISTINCT
  co.class_id,
  k.student_id
FROM krs k
JOIN krs_items ki ON ki.krs_id = k.id
JOIN courses co ON co.id = ki.course_id
WHERE k.status = 'APPROVED'
  AND co.record_status = 'active'
  AND NOT EXISTS (
    SELECT 1
    FROM class_students cs
    WHERE cs.class_id = co.class_id
      AND cs.student_id = k.student_id
  )`,

  // 3) Remove stale class enrollments that don't match approved KRS
  `DELETE FROM class_students cs
WHERE NOT EXISTS (
  SELECT 1
  FROM krs k
  JOIN krs_items ki ON ki.krs_id = k.id
  JOIN courses co ON co.id = ki.course_id
  WHERE k.student_id = cs.student_id
    AND co.class_id = cs.class_id
    AND k.status = 'APPROVED'
    AND co.record_status = 'active'
)`,

  // 4) Backfill KRS items for class-enrolled students
  `INSERT INTO krs_items (krs_id, course_id)
SELECT DISTINCT
  k.id,
  co.id
FROM class_students cs
JOIN students s ON s.id = cs.student_id AND s.record_status = 'active'
JOIN courses co ON co.class_id = cs.class_id AND co.record_status = 'active'
JOIN krs k ON k.student_id = cs.student_id AND k.status = 'APPROVED'
WHERE NOT EXISTS (
  SELECT 1
  FROM krs_items ki
  WHERE ki.krs_id = k.id
    AND ki.course_id = co.id
)`,

  // 5) Recalculate total_credits on each KRS
  `UPDATE krs k
SET
  total_credits = sub.total,
  updated_at = NOW()
FROM (
  SELECT
    k2.id AS krs_id,
    COALESCE(SUM(co.credits), 0) AS total
  FROM krs k2
  LEFT JOIN krs_items ki ON ki.krs_id = k2.id
  LEFT JOIN courses co ON co.id = ki.course_id AND co.record_status = 'active'
  GROUP BY k2.id
) sub
WHERE k.id = sub.krs_id
  AND k.total_credits IS DISTINCT FROM sub.total`,

  // 6) Set assignment creator to the course's lecturer
  `UPDATE assignments a
SET
  created_by = sub.lecturer_user_id,
  updated_by = sub.lecturer_user_id,
  updated_at = NOW()
FROM (
  SELECT DISTINCT ON (a2.id)
    a2.id AS assignment_id,
    l.user_id AS lecturer_user_id
  FROM assignments a2
  JOIN courses c ON c.id = a2.course_id
  JOIN class_lecturers cl ON cl.class_id = c.class_id
  JOIN lecturers l ON l.id = cl.lecturer_id
  WHERE a2.record_status = 'active'
    AND c.record_status = 'active'
  ORDER BY a2.id, cl.id
) sub
WHERE a.id = sub.assignment_id
  AND a.record_status = 'active'
  AND a.created_by IS DISTINCT FROM sub.lecturer_user_id`,
];

async function main(): Promise<void> {
  await prisma.$transaction(async (tx) => {
    for (const statement of FIX_STATEMENTS) {
      await tx.$executeRawUnsafe(statement);
    }
  });

  const courses = await prisma.course.findMany({
    where: { recordStatus: 'active' },
    include: {
      class: {
        select: {
          name: true,
          _count: { select: { classStudents: true } },
        },
      },
      creator: { select: { email: true, role: true } },
    },
    orderBy: { id: 'asc' },
  });

  console.log('Course enrollment fix applied successfully.\n');
  for (const c of courses) {
    console.log(
      `  [${c.id}] ${c.title} | class: ${c.class.name} | dosen: ${c.creator.email} (${c.creator.role}) | peserta: ${c.class._count.classStudents}`,
    );
  }
}

main()
  .catch((err) => {
    console.error('Failed to apply course enrollment fix:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
