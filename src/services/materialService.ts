import prisma from '../utils/prisma.js';
import { AppError } from '../middleware/errorHandler.js';

export interface CreateMaterialData {
  title: string;
  description?: string;
  courseId: number;
  fileUrl?: string;
}

export interface UpdateMaterialData {
  title?: string;
  description?: string;
  fileUrl?: string;
}

export class MaterialService {
  async createMaterial(data: CreateMaterialData, userId: number) {
    const course = await prisma.course.findUnique({
      where: { id: data.courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found or inactive', 404);
    }

    const material = await prisma.courseMaterial.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        fileUrl: data.fileUrl ?? null,
        courseId: data.courseId,
        recordStatus: 'active',
        createdBy: userId,
        updatedBy: userId,
      },
      include: {
        course: { select: { id: true, title: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Material created successfully', data: material };
  }

  async getMaterials(courseId: number, skip = 0, take = 20) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course || course.recordStatus !== 'active') {
      throw new AppError('Course not found', 404);
    }

    const where = { courseId, recordStatus: 'active' as const };

    const [total, materials] = await prisma.$transaction([
      prisma.courseMaterial.count({ where }),
      prisma.courseMaterial.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          creator: { select: { id: true, email: true } },
        },
      }),
    ]);

    return {
      courseId,
      courseTitle: course.title,
      data: materials,
      pagination: { skip, take, total },
    };
  }

  async getMaterialById(materialId: number) {
    const material = await prisma.courseMaterial.findUnique({
      where: { id: materialId },
      include: {
        course: {
          select: { id: true, title: true, classId: true },
        },
        creator: { select: { id: true, email: true } },
        updater: { select: { id: true, email: true } },
      },
    });

    if (!material || material.recordStatus !== 'active') {
      throw new AppError('Material not found', 404);
    }

    return { data: material };
  }

  async updateMaterial(
    materialId: number,
    data: UpdateMaterialData,
    userId: number,
  ) {
    const material = await prisma.courseMaterial.findUnique({
      where: { id: materialId },
    });

    if (!material || material.recordStatus !== 'active') {
      throw new AppError('Material not found', 404);
    }

    // If the attached file changes, the cached AI summary no longer reflects
    // the document, so clear it. The next summarize request regenerates it.
    const fileChanged =
      data.fileUrl !== undefined && data.fileUrl !== material.fileUrl;

    // Clear per-user cached summaries for this material when the file changes.
    if (fileChanged) {
      await prisma.materialSummary.deleteMany({
        where: { materialId },
      });
    }

    const updated = await prisma.courseMaterial.update({
      where: { id: materialId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.fileUrl !== undefined && { fileUrl: data.fileUrl }),
        ...(fileChanged && {
          aiSummary: null,
          aiSummarySourceUrl: null,
          aiSummaryGeneratedAt: null,
        }),
        updatedBy: userId,
      },
      include: {
        course: { select: { id: true, title: true } },
        creator: { select: { id: true, email: true } },
      },
    });

    return { message: 'Material updated successfully', data: updated };
  }

  async deleteMaterial(materialId: number, userId: number) {
    const material = await prisma.courseMaterial.findUnique({
      where: { id: materialId },
    });

    if (!material || material.recordStatus !== 'active') {
      throw new AppError('Material not found', 404);
    }

    await prisma.courseMaterial.update({
      where: { id: materialId },
      data: { recordStatus: 'inactive', updatedBy: userId },
    });

    return { message: 'Material deleted successfully', materialId };
  }
}

const materialService = new MaterialService();
export default materialService;
