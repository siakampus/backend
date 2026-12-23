import bcrypt from 'bcrypt';
import prisma from '../utils/prisma.js';
import { auth } from '../lib/auth.js';
import { sendPasswordResetEmail, sendStudentAdmissionEmail } from './emailService.js';

const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);

const VALID_ROLES = [
  'guest',
  'calon_mahasiswa',
  'student',
  'assistant_lecturer',
  'lecturer',
  'admin',
] as const;

export type UserRole = (typeof VALID_ROLES)[number];

export interface UserFilters {
  role?: string;
  recordStatus?: string;
  search?: string; // email or name
  facultyId?: string;
  majorId?: string;
  classId?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function generateTempPassword(): string {
  const chars =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
  return Array.from({ length: 12 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length)),
  ).join('');
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------
export class UserManagementService {
  // -------------------------------------------------------------------------
  // Admin-created user — creates business User + BetterAuth AuthUser/Account
  // -------------------------------------------------------------------------
  async createUser(
    data: {
      email: string;
      name: string;
      password: string;
      role?: string;
    },
    adminId: number,
  ) {
    const { email, name, password, role = 'guest' } = data;

    // Validate role
    if (!VALID_ROLES.includes(role as UserRole)) {
      const err: any = new Error(
        `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`,
      );
      err.statusCode = 400;
      throw err;
    }

    // Validate password
    if (!password || password.length < 8) {
      const err: any = new Error(
        'Password is required and must be at least 8 characters',
      );
      err.statusCode = 400;
      throw err;
    }

    // Check for duplicate email
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      const err: any = new Error('A user with this email already exists');
      err.statusCode = 409;
      throw err;
    }

    const existingAuth = await prisma.authUser.findUnique({ where: { email } });
    if (existingAuth) {
      const err: any = new Error('A user with this email already exists');
      err.statusCode = 409;
      throw err;
    }

    // Hash the admin-provided password
    const ctx = await auth.$context;
    const betterAuthPassword = await ctx.password.hash(password);
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the business user
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          role,
          recordStatus: 'active',
          createdBy: adminId,
          updatedBy: adminId,
        },
      });

      // 2. Create the BetterAuth user
      const authUserId = crypto.randomUUID();
      await tx.authUser.create({
        data: {
          id: authUserId,
          name,
          email,
          emailVerified: true,
          role,
          createdAt: new Date(),
        },
      });

      // 3. Create a credential account for BetterAuth
      await tx.authAccount.create({
        data: {
          id: crypto.randomUUID(),
          userId: authUserId,
          accountId: authUserId,
          providerId: 'credential',
          password: betterAuthPassword,
          createdAt: new Date(),
        },
      });

      // 4. Auto-create Student record if role is 'student'
      if (role === 'student') {
        const now = new Date();
        await tx.student.create({
          data: {
            createdBy: user.id,
            updatedBy: adminId,
            recordStatus: 'active',
            studentDate: Number(
              now.getFullYear().toString() +
                String(now.getMonth() + 1).padStart(2, '0'),
            ),
            studentDataId: user.id.toString(),
            userId: user.id,
          },
        });
      }

      return {
        id: user.id,
        email: user.email,
        name,
        role: user.role,
        recordStatus: user.recordStatus,
        createdAt: user.createdAt,
      };
    });

    // Send welcome email with the password (fire-and-forget)
    sendPasswordResetEmail(email, name, password).catch((err) => {
      console.error(
        '[UserManagementService] Welcome email failed:',
        err,
      );
    });

    return result;
  }

  // -------------------------------------------------------------------------
  // List users — paginated + filterable
  // -------------------------------------------------------------------------
  async getUsers(filters: UserFilters = {}, skip = 0, take = 20) {
    const where: any = {};

    if (filters.role) {
      where.role = filters.role;
    }
    if (filters.recordStatus) {
      where.recordStatus = filters.recordStatus;
    }
    if (filters.search) {
      where.email = { contains: filters.search, mode: 'insensitive' };
    }

    if (filters.facultyId || filters.majorId || filters.classId) {
      const studentWhere: any = {};
      
      if (filters.facultyId) {
        studentWhere.major = {
          department: {
            facultyId: Number(filters.facultyId)
          }
        };
      }
      if (filters.majorId) {
        studentWhere.majorId = Number(filters.majorId);
      }
      if (filters.classId) {
        studentWhere.classStudents = {
          some: {
            classId: Number(filters.classId)
          }
        };
      }

      const matchingStudents = await prisma.student.findMany({
        where: studentWhere,
        select: { studentDataId: true }
      });
      
      const matchingUserIds = matchingStudents
        .map(s => Number(s.studentDataId))
        .filter(id => !isNaN(id));
        
      where.id = { in: matchingUserIds };
    }

    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          role: true,
          recordStatus: true,
          profilePicture: true,
          createdAt: true,
          updatedAt: true,
          // include registration / lecturer profile for context
          registration: {
            select: {
              id: true,
              status: true,
              isValidated: true,
              registrationData: {
                select: {
                  faculty: true,
                  programChoice1Faculty: true,
                  fullName: true,
                }
              }
            },
          },
          lecturer: {
            include: {
              classLecturers: {
                include: {
                  class: {
                    include: {
                      courses: true,
                    },
                  },
                },
              },
            },
          },
          students: {
            include: {
              major: {
                include: {
                  department: {
                    include: {
                      faculty: true
                    }
                  }
                }
              }
            }
          },
        },
      }),
    ]);

    // Fetch actual student records linked by studentDataId (since user.students is just records *created* by them)
    const studentDataIds = users.filter((u: any) => u.role === 'student').map((u: any) => u.id.toString());
    const studentRecords = await prisma.student.findMany({
      where: { studentDataId: { in: studentDataIds } },
      include: {
        major: {
          include: { department: { include: { faculty: true } } }
        }
      }
    });

    const formattedData = users.map((user: any) => {
      if (user.role === 'lecturer' && user.lecturer) {
        // Aggregate courses from class assignments
        const taughtCourses = user.lecturer.classLecturers?.flatMap((cl: any) => 
          cl.class?.courses?.map((c: any) => c.title) || []
        ) || [];
        
        // Remove duplicates and join, or fallback to profile course
        const displayCourses = taughtCourses.length > 0 
          ? Array.from(new Set(taughtCourses)).join(', ') 
          : user.lecturer.course;

        return {
          ...user,
          fullName: user.lecturer.fullName,
          nip: user.lecturer.nip,
          nik: user.lecturer.nik,
          phoneNumber: user.lecturer.phoneNumber,
          faculty: user.lecturer.faculty,
          course: displayCourses,
          academics: user.lecturer.academics,
          status: user.lecturer.status,
        };
      } else if (user.role === 'student') {
        const regData = user.registration?.registrationData?.[0];
        
        // Find faculty from student record linked by studentDataId
        const studentRecord = studentRecords.find((s: any) => s.studentDataId === user.id.toString());
        const studentFaculty = studentRecord?.major?.department?.faculty?.name;
        
        // Fallback to registration data if not found
        const faculty = studentFaculty || regData?.faculty || regData?.programChoice1Faculty;
        
        return {
          ...user,
          faculty,
          name: regData?.fullName || user.email,
        };
      }
      return user;
    });

    return { total, skip, take, data: formattedData };
  }

  // -------------------------------------------------------------------------
  // Get single user with full registration data
  // -------------------------------------------------------------------------
  async getUserById(id: number) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        recordStatus: true,
        profilePicture: true,
        createdAt: true,
        updatedAt: true,
        registration: {
          include: { registrationData: true },
        },
        lecturer: true,
      },
    });

    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    return user;
  }

  // -------------------------------------------------------------------------
  // Change user role
  // Syncs both the business `users` table and the BetterAuth `auth_users` table.
  // -------------------------------------------------------------------------
  async updateUserRole(userId: number, role: string, adminId: number) {
    if (!VALID_ROLES.includes(role as UserRole)) {
      const err: any = new Error(
        `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`,
      );
      err.statusCode = 400;
      throw err;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    // Prevent demoting yourself (safety guard against self-lockout)
    if (user.role === 'admin' && role !== 'admin' && userId === adminId) {
      const err: any = new Error(
        'You cannot demote your own admin account.',
      );
      err.statusCode = 403;
      throw err;
    }

    await prisma.$transaction(async (tx) => {
      // business user
      await tx.user.update({
        where: { id: userId },
        data: { role, updatedBy: adminId },
      });
      // BetterAuth sidecar — sync role
      await tx.authUser.updateMany({
        where: { email: user.email },
        data: { role },
      });

      // Auto-create Student record when promoting to 'student'
      // so that downstream lookups (KRS, courses, assignments, etc.) can find it.
      if (role === 'student') {
        const existingStudent = await tx.student.findFirst({
          where: { createdBy: userId, recordStatus: 'active' },
        });

        if (!existingStudent) {
          const now = new Date();
          await tx.student.create({
            data: {
              createdBy: userId,
              updatedBy: adminId,
              recordStatus: 'active',
              studentDate: Number(now.getFullYear().toString() + String(now.getMonth() + 1).padStart(2, '0')),
              studentDataId: userId.toString(),
              userId: userId,
            },
          });
        }
      }
    });

    // Send admission email when a guest is promoted to student
    if (user.role === 'guest' && role === 'student') {
      sendStudentAdmissionEmail(user.email).catch((err) => {
        console.error('[UserManagementService] Student admission email failed:', err);
      });
    }

    const updated = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, recordStatus: true },
    });

    return updated;
  }

  // -------------------------------------------------------------------------
  // Activate / deactivate user
  // -------------------------------------------------------------------------
  async updateUserStatus(
    userId: number,
    recordStatus: 'active' | 'inactive',
    adminId: number,
  ) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    await prisma.user.update({
      where: { id: userId },
      data: { recordStatus, updatedBy: adminId },
    });

    return { id: userId, email: user.email, recordStatus };
  }

  // -------------------------------------------------------------------------
  // Reset password — generates temp password, updates auth_accounts, emails user
  // -------------------------------------------------------------------------
  async resetUserPassword(userId: number, adminId: number) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const tempPassword = generateTempPassword();
    const ctx = await auth.$context;
    const betterAuthPassword = await ctx.password.hash(tempPassword);
    const hashedPassword = await bcrypt.hash(tempPassword, SALT_ROUNDS);

    // Find and update the BetterAuth credential account
    const authAccount = await prisma.authAccount.findFirst({
      where: {
        user: { email: user.email },
        providerId: 'credential',
      },
    });

    if (!authAccount) {
      const err: any = new Error(
        'No credential account found for this user. They may be using a social login.',
      );
      err.statusCode = 422;
      throw err;
    }

    await prisma.authAccount.update({
      where: { id: authAccount.id },
      data: { password: betterAuthPassword, updatedAt: new Date() },
    });

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Derive display name from lecturer profile or email
    const lecturer = await prisma.lecturer.findFirst({
      where: { userId },
      select: { fullName: true },
    });
    const displayName = lecturer?.fullName ?? user.email;

    try {
      await sendPasswordResetEmail(user.email, displayName, tempPassword);
    } catch (emailErr) {
      console.error('[UserManagementService] Password reset email failed:', emailErr);
    }

    return {
      message: 'Password reset successfully. Temporary password sent to user email.',
      email: user.email,
      // expose in dev for testing
      ...(process.env.NODE_ENV !== 'production' && { tempPassword }),
    };
  }

  // -------------------------------------------------------------------------
  // Delete user — nullifies audit FK columns on related tables first,
  // then removes auth_users (cascades sessions/accounts) and the business user.
  // Admins cannot delete other admins or themselves.
  // -------------------------------------------------------------------------
  async deleteUser(userId: number, adminId: number) {
    if (userId === adminId) {
      const err: any = new Error('You cannot delete your own account.');
      err.statusCode = 403;
      throw err;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      const err: any = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role === 'admin') {
      const err: any = new Error(
        'Cannot delete an admin account. Demote the user first if deletion is intentional.',
      );
      err.statusCode = 403;
      throw err;
    }

    await prisma.$transaction(async (tx) => {
      // Nullify non-cascading audit FKs so the user row can be removed
      await tx.student.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.student.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.lecturer.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.lecturer.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.class.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.class.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.attendance.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.attendance.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.message.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.message.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.course.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.course.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.assignment.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.assignment.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.payment.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.payment.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.bill.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.bill.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });
      await tx.grade.updateMany({
        where: { createdBy: userId },
        data: { createdBy: adminId },
      });
      await tx.grade.updateMany({
        where: { updatedBy: userId },
        data: { updatedBy: adminId },
      });

      // Delete the BetterAuth user (cascades to auth_sessions and auth_accounts)
      await tx.authUser.deleteMany({ where: { email: user.email } });

      // Delete the business user (cascades registration, registrationData,
      // bills, messages, messageRecipients, userAdmissionHistories, chatSessions)
      await tx.user.delete({ where: { id: userId } });
    });

    return { message: `User '${user.email}' deleted successfully.`, email: user.email };
  }
}

export default new UserManagementService();
