import prisma from '../utils/prisma.js';

// ---------------------------------------------------------------------------
// Service: Assistant Lecturer Assignment
//
// Design: "Global role" approach — User.role changes system-wide.
// The assigning lecturer ID is recorded via updatedBy on the User record;
// a per-class junction table can be added in a future migration if needed.
// ---------------------------------------------------------------------------
export class AssistantLecturerService {
  // -------------------------------------------------------------------------
  // Assign a student as assistant lecturer
  // -------------------------------------------------------------------------
  async assignAssistant(studentUserId: number, lecturerUserId: number) {
    const student = await prisma.user.findUnique({
      where: { id: studentUserId },
    });

    if (!student) {
      const err: any = new Error('Student user not found');
      err.statusCode = 404;
      throw err;
    }

    if (student.role !== 'student') {
      const err: any = new Error(
        `Only users with role 'student' can be assigned as assistant lecturer. Current role: '${student.role}'`,
      );
      err.statusCode = 422;
      throw err;
    }

    if (student.recordStatus !== 'active') {
      const err: any = new Error(
        'Cannot assign an inactive user as assistant lecturer',
      );
      err.statusCode = 422;
      throw err;
    }

    await prisma.$transaction([
      // Business user
      prisma.user.update({
        where: { id: studentUserId },
        data: {
          role: 'assistant_lecturer',
          updatedBy: lecturerUserId,
        },
      }),
      // BetterAuth sidecar — sync role
      prisma.authUser.updateMany({
        where: { email: student.email },
        data: { role: 'assistant_lecturer' },
      }),
    ]);

    return {
      message: 'Student successfully assigned as assistant lecturer',
      userId: studentUserId,
      email: student.email,
      previousRole: 'student',
      newRole: 'assistant_lecturer',
    };
  }

  // -------------------------------------------------------------------------
  // Remove assistant lecturer role — revert to student
  // -------------------------------------------------------------------------
  async removeAssistant(studentUserId: number, lecturerUserId: number) {
    const user = await prisma.user.findUnique({
      where: { id: studentUserId },
    });

    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role !== 'assistant_lecturer') {
      const err: any = new Error(
        `User is not an assistant lecturer. Current role: '${user.role}'`,
      );
      err.statusCode = 422;
      throw err;
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: studentUserId },
        data: {
          role: 'student',
          updatedBy: lecturerUserId,
        },
      }),
      prisma.authUser.updateMany({
        where: { email: user.email },
        data: { role: 'student' },
      }),
    ]);

    return {
      message: 'Assistant lecturer role removed. User reverted to student.',
      userId: studentUserId,
      email: user.email,
      previousRole: 'assistant_lecturer',
      newRole: 'student',
    };
  }

  // -------------------------------------------------------------------------
  // List all assistant lecturers in the system
  // -------------------------------------------------------------------------
  async listAssistants(skip = 0, take = 20) {
    const where = { role: 'assistant_lecturer', recordStatus: 'active' };

    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          email: true,
          role: true,
          recordStatus: true,
          updatedAt: true,
          updatedBy: true,
          // Registration data for the student's name
          registration: {
            select: {
              registrationData: {
                select: { fullName: true },
              },
            },
          },
        },
      }),
    ]);

    return {
      total,
      skip,
      take,
      data: users.map((u: any) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        recordStatus: u.recordStatus,
        fullName: (u.registration as any)?.registrationData?.fullName ?? null,
        promotedAt: u.updatedAt,
        promotedByUserId: u.updatedBy,
      })),
    };
  }
}

export default new AssistantLecturerService();
