import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

// ---------------------------------------------------------------------------
// enrollCourse — add a course to the student's KRS for the active term
// ---------------------------------------------------------------------------
async function enrollCourse(studentId: number, courseId: number) {
  // 1. Active academic term
  const activeTerm = await prisma.academicTerm.findFirst({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  if (!activeTerm) {
    throw new AppError('No active academic term', 404);
  }

  // 2. Course exists and is active
  const course = await prisma.course.findFirst({
    where: { id: courseId, recordStatus: 'active' },
    select: { id: true, title: true, credits: true, classId: true },
  });

  if (!course) {
    throw new AppError('Course not found or inactive', 404);
  }

  // 3. Auto-enroll the student in the class that owns the course
  //    (KRS is how students pick courses, so class enrollment follows)
  const classEnrollment = await prisma.classStudent.findFirst({
    where: { studentId, classId: course.classId },
  });

  if (!classEnrollment) {
    await prisma.classStudent.create({
      data: { classId: course.classId, studentId },
    });
  }

  // 4. Upsert KRS record for this student + active term
  let krs = await prisma.krs.findFirst({
    where: { studentId, academicTermId: activeTerm.id },
  });

  if (krs && krs.status === 'APPROVED') {
    throw new AppError(
      'KRS has already been approved — modifications are not allowed',
      409,
    );
  }

  if (!krs) {
    krs = await prisma.krs.create({
      data: {
        studentId,
        academicTermId: activeTerm.id,
        status: 'draft',
        totalCredits: 0,
      },
    });
  }

  // 5. Check for duplicate KRS item
  const existing = await prisma.krsItem.findFirst({
    where: { krsId: krs.id, courseId },
  });

  if (existing) {
    throw new AppError('Course is already in your KRS', 409);
  }

  // 6. Create KRS item
  const krsItem = await prisma.krsItem.create({
    data: { krsId: krs.id, courseId },
    include: {
      course: {
        select: { id: true, title: true, description: true, credits: true },
      },
    },
  });

  // 7. Recalculate total credits
  const totalCredits = await prisma.krsItem
    .findMany({
      where: { krsId: krs.id },
      include: { course: { select: { credits: true } } },
    })
    .then((items) => items.reduce((sum, i) => sum + i.course.credits, 0));

  await prisma.krs.update({
    where: { id: krs.id },
    data: { totalCredits },
  });

  return {
    krsId: krs.id,
    totalCredits,
    item: {
      id: krsItem.id,
      course: krsItem.course,
    },
  };
}

export default { enrollCourse };
