-- =============================================================================
-- Fix course ownership, class enrollments, and KRS ↔ class consistency
-- Run: npm run db:fix-courses
-- =============================================================================

BEGIN;

-- 1) Set course creator/updater to the class lecturer (not admin)
--    Uses the first lecturer assigned to each class.
UPDATE courses c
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
  AND c.created_by IS DISTINCT FROM sub.lecturer_user_id;

-- 2) Backfill class_students from approved KRS items
--    Students who registered for a course must appear in that class's peserta list.
INSERT INTO class_students (class_id, student_id)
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
  );

-- 3) Remove stale class enrollments that don't match any approved KRS course
DELETE FROM class_students cs
WHERE NOT EXISTS (
  SELECT 1
  FROM krs k
  JOIN krs_items ki ON ki.krs_id = k.id
  JOIN courses co ON co.id = ki.course_id
  WHERE k.student_id = cs.student_id
    AND co.class_id = cs.class_id
    AND k.status = 'APPROVED'
    AND co.record_status = 'active'
);

-- 4) Backfill KRS items for students already in a class but missing course rows
INSERT INTO krs_items (krs_id, course_id)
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
);

-- 5) Recalculate total_credits on each KRS from its items
UPDATE krs k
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
  AND k.total_credits IS DISTINCT FROM sub.total;

-- 6) Set assignment creator to the course's lecturer (via class)
UPDATE assignments a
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
  AND a.created_by IS DISTINCT FROM sub.lecturer_user_id;

COMMIT;

-- Verification queries (informational)
SELECT
  c.id,
  c.title,
  cls.name AS class_name,
  u_creator.email AS creator_email,
  u_creator.role AS creator_role,
  (SELECT COUNT(*) FROM class_students cs WHERE cs.class_id = c.class_id) AS peserta_count
FROM courses c
JOIN classes cls ON cls.id = c.class_id
JOIN users u_creator ON u_creator.id = c.created_by
WHERE c.record_status = 'active'
ORDER BY c.id;
