import prisma from '../utils/prisma.js';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface CreateFacultyData {
  name: string;
}

export interface UpdateFacultyData {
  name?: string;
}

export interface CreateMajorData {
  name: string;
  departmentId: number;
}

export interface UpdateMajorData {
  name?: string;
  departmentId?: number;
}

// ── Service ────────────────────────────────────────────────────────────────────

class JurusanService {
  // ── Faculty ─────────────────────────────────────────────────────────────────

  async getFaculties() {
    const faculties = await prisma.faculty.findMany({
      orderBy: { name: 'asc' },
      include: {
        departments: {
          include: {
            majors: {
              orderBy: { name: 'asc' },
            },
          },
        },
      },
    });
    const mappedFaculties = faculties.map(f => ({
      ...f,
      majors: f.departments.flatMap(d => d.majors),
    }));
    return { data: mappedFaculties, total: mappedFaculties.length };
  }

  async getFacultyById(id: number) {
    const faculty = await prisma.faculty.findUnique({
      where: { id },
      include: {
        departments: { include: { majors: { orderBy: { name: 'asc' } } } },
      },
    });
    if (!faculty) {
      const error = new Error('Faculty not found');
      (error as any).statusCode = 404;
      throw error;
    }
    return {
      ...faculty,
      majors: faculty.departments.flatMap(d => d.majors),
    };
  }

  async createFaculty(data: CreateFacultyData) {
    if (!data.name || data.name.trim() === '') {
      const error = new Error('Faculty name is required');
      (error as any).statusCode = 400;
      throw error;
    }
    const faculty = await prisma.faculty.create({
      data: { name: data.name.trim() },
      include: { departments: { include: { majors: true } } },
    });
    return { 
      message: 'Faculty created', 
      data: {
        ...faculty,
        majors: faculty.departments.flatMap(d => d.majors),
      } 
    };
  }

  async updateFaculty(id: number, data: UpdateFacultyData) {
    const existing = await prisma.faculty.findUnique({ where: { id } });
    if (!existing) {
      const error = new Error('Faculty not found');
      (error as any).statusCode = 404;
      throw error;
    }
    if (data.name !== undefined && data.name.trim() === '') {
      const error = new Error('Faculty name cannot be empty');
      (error as any).statusCode = 400;
      throw error;
    }
    const updated = await prisma.faculty.update({
      where: { id },
      data: { name: data.name?.trim() },
      include: { departments: { include: { majors: true } } },
    });
    return { 
      message: 'Faculty updated', 
      data: {
        ...updated,
        majors: updated.departments.flatMap(d => d.majors),
      } 
    };
  }

  async deleteFaculty(id: number) {
    const existing = await prisma.faculty.findUnique({
      where: { id },
      include: { departments: true },
    });
    if (!existing) {
      const error = new Error('Faculty not found');
      (error as any).statusCode = 404;
      throw error;
    }
    if (existing.departments.length > 0) {
      const error = new Error(
        `Cannot delete: ${existing.departments.length} department(s) belong to this faculty. Delete or reassign them first.`,
      );
      (error as any).statusCode = 409;
      throw error;
    }
    await prisma.faculty.delete({ where: { id } });
    return { message: 'Faculty deleted' };
  }

  // ── Major ────────────────────────────────────────────────────────────────────

  async getMajors(departmentId?: number) {
    const where: any = {};
    if (departmentId) where.departmentId = departmentId;
    const majors = await prisma.major.findMany({
      where,
      orderBy: { name: 'asc' },
      include: { department: { include: { faculty: true } } },
    });
    return { data: majors, total: majors.length };
  }

  async getMajorById(id: number) {
    const major = await prisma.major.findUnique({
      where: { id },
      include: {
        department: { include: { faculty: true } },
        lecturers: {
          select: { id: true, fullName: true, nip: true, status: true },
        },
      },
    });
    if (!major) {
      const error = new Error('Major not found');
      (error as any).statusCode = 404;
      throw error;
    }
    return major;
  }

  async createMajor(data: CreateMajorData) {
    if (!data.name || data.name.trim() === '') {
      const error = new Error('Major name is required');
      (error as any).statusCode = 400;
      throw error;
    }
    const department = await prisma.department.findUnique({
      where: { id: data.departmentId },
    });
    if (!department) {
      const error = new Error('Department not found');
      (error as any).statusCode = 404;
      throw error;
    }
    const major = await prisma.major.create({
      data: { name: data.name.trim(), departmentId: data.departmentId },
      include: { department: { include: { faculty: true } } },
    });
    return { message: 'Major created', data: major };
  }

  async updateMajor(id: number, data: UpdateMajorData) {
    const existing = await prisma.major.findUnique({ where: { id } });
    if (!existing) {
      const error = new Error('Major not found');
      (error as any).statusCode = 404;
      throw error;
    }
    if (data.name !== undefined && data.name.trim() === '') {
      const error = new Error('Major name cannot be empty');
      (error as any).statusCode = 400;
      throw error;
    }
    if (data.departmentId !== undefined) {
      const department = await prisma.department.findUnique({
        where: { id: data.departmentId },
      });
      if (!department) {
        const error = new Error('Department not found');
        (error as any).statusCode = 404;
        throw error;
      }
    }
    const updated = await prisma.major.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.departmentId !== undefined && { departmentId: data.departmentId }),
      },
      include: { department: { include: { faculty: true } } },
    });
    return { message: 'Major updated', data: updated };
  }

  async deleteMajor(id: number) {
    const existing = await prisma.major.findUnique({
      where: { id },
      include: {
        lecturers: { select: { id: true } },
      },
    });
    if (!existing) {
      const error = new Error('Major not found');
      (error as any).statusCode = 404;
      throw error;
    }

    // Nullify FK references before deleting
    if (existing.lecturers.length > 0) {
      await prisma.lecturer.updateMany({
        where: { majorId: id },
        data: { majorId: null },
      });
    }
    await prisma.course.updateMany({
      where: { majorId: id },
      data: { majorId: null },
    });

    await prisma.major.delete({ where: { id } });
    return { message: 'Major deleted' };
  }
}

export default new JurusanService();
