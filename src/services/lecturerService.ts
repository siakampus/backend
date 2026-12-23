import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import prisma from '../utils/prisma.js';
import { auth } from '../lib/auth.js';
import {
  sendLecturerWelcomeEmail,
} from './emailService.js';

const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface CreateLecturerData {
  email: string;
  fullName: string;
  nip: string;
  nik: string;
  phoneNumber: string;
  faculty: string;
  course?: string;
  academics: string;
  /** Optional override — if omitted, a random temp password is generated */
  tempPassword?: string;
  /** Optional link to a major (jurusan) */
  majorId?: number;
}

export interface UpdateLecturerData {
  fullName?: string;
  nip?: string;
  nik?: string;
  phoneNumber?: string;
  faculty?: string;
  course?: string;
  academics?: string;
  status?: string;
  majorId?: number | null;
}

export interface LecturerFilters {
  faculty?: string;
  status?: string;
  search?: string; // searches fullName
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
export class LecturerService {
  // -------------------------------------------------------------------------
  // Create lecturer (admin only)
  // Creates: User (role=lecturer) + AuthUser + AuthAccount + Lecturer profile
  // Then emails temp credentials to the lecturer.
  // -------------------------------------------------------------------------
  async createLecturer(data: CreateLecturerData, adminId: number) {
    const tempPassword = data.tempPassword ?? generateTempPassword();
    const ctx = await auth.$context;
    const betterAuthPassword = await ctx.password.hash(tempPassword);
    const hashedPassword = await bcrypt.hash(tempPassword, SALT_ROUNDS);
    const authUserId = randomUUID();
    const authAccountId = randomUUID();
    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // Guard: email uniqueness
      const existingUser = await tx.user.findUnique({
        where: { email: data.email },
      });
      if (existingUser) {
        const err: any = new Error('Email is already registered');
        err.statusCode = 409;
        throw err;
      }

      const existingAuth = await tx.authUser.findUnique({
        where: { email: data.email },
      });
      if (existingAuth) {
        const err: any = new Error('Email is already registered in auth system');
        err.statusCode = 409;
        throw err;
      }

      // 1. Business user
      const user = await tx.user.create({
        data: {
          email: data.email,
          password: '', // credentials live in auth_accounts
          role: 'lecturer',
          recordStatus: 'active',
          createdBy: adminId,
          updatedBy: adminId,
        },
      });

      // 2. BetterAuth sidecar — AuthUser
      await tx.authUser.create({
        data: {
          id: authUserId,
          name: data.fullName,
          email: data.email,
          emailVerified: true,
          role: 'lecturer',
          createdAt: now,
          updatedAt: now,
        },
      });

      // 3. BetterAuth sidecar — AuthAccount (email+password credential)
      await tx.authAccount.create({
        data: {
          id: authAccountId,
          userId: authUserId,
          accountId: data.email,
          providerId: 'credential',
          password: betterAuthPassword,
          createdAt: now,
          updatedAt: now,
        },
      });

      // 4. Lecturer profile
      const lecturer = await tx.lecturer.create({
        data: {
          nip: data.nip,
          nik: data.nik,
          fullName: data.fullName,
          phoneNumber: data.phoneNumber,
          faculty: data.faculty,
          course: data.course || '',
          academics: data.academics,
          status: 'active',
          userId: user.id,
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
          ...(data.majorId !== undefined && { majorId: data.majorId }),
        },
        include: {
          major: { include: { department: { include: { faculty: true } } } },
        },
      });

      return { user, lecturer };
    });

    // Send welcome email (outside transaction — network call)
    try {
      await sendLecturerWelcomeEmail(data.email, data.fullName, tempPassword);
    } catch (emailErr) {
      // Non-fatal: account is created; log and continue
      console.error('[LecturerService] Welcome email failed:', emailErr);
    }

    return {
      id: result.lecturer.id,
      userId: result.user.id,
      email: result.user.email,
      fullName: result.lecturer.fullName,
      nip: result.lecturer.nip,
      nik: result.lecturer.nik,
      phoneNumber: result.lecturer.phoneNumber,
      faculty: result.lecturer.faculty,
      course: result.lecturer.course,
      academics: result.lecturer.academics,
      status: result.lecturer.status,
      recordStatus: result.user.recordStatus,
      createdAt: result.lecturer.createdAt,
      // Expose in development for testing without email
      ...(process.env.NODE_ENV !== 'production' && { tempPassword }),
    };
  }

  // -------------------------------------------------------------------------
  // List lecturers (paginated + filterable)
  // -------------------------------------------------------------------------
  async getLecturers(
    filters: LecturerFilters = {},
    skip = 0,
    take = 20,
  ) {
    const where: any = { recordStatus: 'active' };

    if (filters.faculty) {
      where.faculty = { contains: filters.faculty, mode: 'insensitive' };
    }
    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.search) {
      where.fullName = { contains: filters.search, mode: 'insensitive' };
    }

    const [total, lecturers] = await prisma.$transaction([
      prisma.lecturer.count({ where }),
      prisma.lecturer.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
              recordStatus: true,
              createdAt: true,
            },
          },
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
      }),
    ]);

    return {
      total,
      skip,
      take,
      data: lecturers.map((l) => this.formatLecturer(l)),
    };
  }

  // -------------------------------------------------------------------------
  // Get single lecturer by Lecturer.id
  // -------------------------------------------------------------------------
  async getLecturerById(id: number) {
    const lecturer = await prisma.lecturer.findFirst({
      where: { id, recordStatus: 'active' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            recordStatus: true,
            createdAt: true,
            updatedAt: true,
          },
        },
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
    });

    if (!lecturer) {
      const err: any = new Error('Lecturer not found');
      err.statusCode = 404;
      throw err;
    }

    return this.formatLecturer(lecturer);
  }

  // -------------------------------------------------------------------------
  // Update lecturer profile
  // -------------------------------------------------------------------------
  async updateLecturer(
    id: number,
    data: UpdateLecturerData,
    adminId: number,
  ) {
    const existing = await prisma.lecturer.findFirst({
      where: { id, recordStatus: 'active' },
    });
    if (!existing) {
      const err: any = new Error('Lecturer not found');
      err.statusCode = 404;
      throw err;
    }

    const updated = await prisma.lecturer.update({
      where: { id },
      data: {
        ...(data.fullName !== undefined && { fullName: data.fullName }),
        ...(data.nip !== undefined && { nip: data.nip }),
        ...(data.nik !== undefined && { nik: data.nik }),
        ...(data.phoneNumber !== undefined && {
          phoneNumber: data.phoneNumber,
        }),
        ...(data.faculty !== undefined && { faculty: data.faculty }),
        ...(data.course !== undefined && { course: data.course }),
        ...(data.academics !== undefined && { academics: data.academics }),
        ...(data.status !== undefined && { status: data.status }),
        updatedBy: adminId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            recordStatus: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    return this.formatLecturer(updated);
  }

  // -------------------------------------------------------------------------
  // Deactivate lecturer (soft delete)
  // -------------------------------------------------------------------------
  async deactivateLecturer(id: number, adminId: number) {
    const lecturer = await prisma.lecturer.findFirst({
      where: { id, recordStatus: 'active' },
      include: { user: true },
    });
    if (!lecturer) {
      const err: any = new Error('Lecturer not found');
      err.statusCode = 404;
      throw err;
    }

    await prisma.$transaction([
      prisma.lecturer.update({
        where: { id },
        data: { status: 'inactive', recordStatus: 'inactive', updatedBy: adminId },
      }),
      prisma.user.update({
        where: { id: lecturer.userId },
        data: { recordStatus: 'inactive', updatedBy: adminId },
      }),
    ]);

    return { message: 'Lecturer deactivated successfully' };
  }

  // -------------------------------------------------------------------------
  // Reactivate lecturer
  // -------------------------------------------------------------------------
  async reactivateLecturer(id: number, adminId: number) {
    const lecturer = await prisma.lecturer.findFirst({
      where: { id },
      include: { user: true },
    });
    if (!lecturer) {
      const err: any = new Error('Lecturer not found');
      err.statusCode = 404;
      throw err;
    }

    await prisma.$transaction([
      prisma.lecturer.update({
        where: { id },
        data: { status: 'active', recordStatus: 'active', updatedBy: adminId },
      }),
      prisma.user.update({
        where: { id: lecturer.userId },
        data: { recordStatus: 'active', updatedBy: adminId },
      }),
    ]);

    return { message: 'Lecturer reactivated successfully' };
  }

  // -------------------------------------------------------------------------
  // Internal formatter
  // -------------------------------------------------------------------------
  private formatLecturer(lecturer: any) {
    // Aggregate courses from class assignments
    const taughtCourses = lecturer.classLecturers?.flatMap((cl: any) => 
      cl.class?.courses?.map((c: any) => c.title) || []
    ) || [];
    
    // Remove duplicates and join, or fallback to profile course
    const displayCourses = taughtCourses.length > 0 
      ? Array.from(new Set(taughtCourses)).join(', ') 
      : lecturer.course;

    return {
      id: lecturer.id,
      userId: lecturer.userId,
      email: lecturer.user?.email,
      role: lecturer.user?.role,
      fullName: lecturer.fullName,
      nip: lecturer.nip,
      nik: lecturer.nik,
      phoneNumber: lecturer.phoneNumber,
      faculty: lecturer.faculty,
      course: displayCourses,
      academics: lecturer.academics,
      status: lecturer.status,
      recordStatus: lecturer.recordStatus,
      userRecordStatus: lecturer.user?.recordStatus,
      createdAt: lecturer.createdAt,
      updatedAt: lecturer.updatedAt,
    };
  }
}

export default new LecturerService();
