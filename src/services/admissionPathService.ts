import admissionPathRepository from '../repositories/admissionPathRepository.js';
import registrationRepository from '../repositories/registrationRepository.js';
import prisma from '../utils/prisma.js';

interface SelectResult {
  message: string;
  admissionPathId: number;
  name: string;
  registrationId: number;
}

interface SelectedPath {
  admissionPathId: number;
  name: string;
  description: string;
}

interface AllPathsResponse {
  data: any[];
  pagination: {
    skip: number;
    take: number;
    total: number;
  };
}

class AdmissionPathService {
  async getActiveAdmissionPaths(): Promise<any[]> {
    const paths = await admissionPathRepository.findActiveAdmissionPaths();
    return paths;
  }

  async selectAdmissionPath(
    userId: number,
    admissionPathId: number,
  ): Promise<SelectResult> {
    const path =
      await admissionPathRepository.findAdmissionPathById(admissionPathId);

    if (!path) {
      const error = new Error('Admission path not found');
      (error as any).statusCode = 404;
      throw error;
    }

    if (path.status !== 'ACTIVE') {
      const error = new Error('Admission path is not active');
      (error as any).statusCode = 400;
      throw error;
    }

    const now = new Date();
    if (now < path.startDate || now > path.endDate) {
      const error = new Error(
        'Admission path is not within the valid date range',
      );
      (error as any).statusCode = 400;
      throw error;
    }

    const existingHistory =
      await admissionPathRepository.findUserAdmissionHistory(userId);
    if (existingHistory) {
      const error = new Error('Admission path already selected');
      (error as any).statusCode = 400;
      throw error;
    }

    let registration =
      await registrationRepository.findRegistrationByUserId(userId);
    if (!registration) {
      registration = await prisma.registration.create({
        data: {
          userId,
          status: 'pending',
        },
      });
    }

    const history = await admissionPathRepository.createUserAdmissionHistory({
      admissionPathId,
      userId,
      registrationId: registration.id,
      admissionDate: now,
    });

    return {
      message: 'Admission path selected',
      admissionPathId: history.admissionPath.id,
      name: history.admissionPath.name,
      registrationId: history.registrationId ?? registration.id,
    };
  }

  async getSelectedAdmissionPath(userId: number): Promise<SelectedPath> {
    const history =
      await admissionPathRepository.findUserAdmissionHistory(userId);

    if (!history) {
      const error = new Error('No admission path selected');
      (error as any).statusCode = 404;
      throw error;
    }

    return {
      admissionPathId: history.admissionPath.id,
      name: history.admissionPath.name,
      description: history.admissionPath.description || '',
    };
  }

  async getAllAdmissionPaths(
    skip: number,
    take: number,
  ): Promise<AllPathsResponse> {
    const { paths, total } =
      await admissionPathRepository.findAllAdmissionPaths(skip, take);

    return {
      data: paths,
      pagination: {
        skip,
        take,
        total,
      },
    };
  }

  // ── Admin CRUD ─────────────────────────────────────────────────────────────

  async createAdmissionPath(data: {
    name: string;
    description?: string;
    startDate: string;
    endDate: string;
    status?: string;
  }): Promise<any> {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      const error = new Error('Invalid startDate or endDate');
      (error as any).statusCode = 400;
      throw error;
    }
    if (startDate >= endDate) {
      const error = new Error('startDate must be before endDate');
      (error as any).statusCode = 400;
      throw error;
    }

    // Each AdmissionPath requires a unique RegistrationFieldConfig.
    // Create a placeholder one for admin-created paths.
    const placeholderSection = await prisma.registrationSection.findFirst({
      select: { id: true },
    });
    if (!placeholderSection) {
      const error = new Error(
        'No registration sections exist. Run seed first.',
      );
      (error as any).statusCode = 500;
      throw error;
    }

    const fieldConfig = await prisma.registrationFieldConfig.create({
      data: {
        fieldName: `admissionPath_${data.name}_${Date.now()}`,
        displayLabel: data.name,
        sectionId: placeholderSection.id,
        isVisible: false,
        isRequired: false,
      },
    });

    const path = await admissionPathRepository.createAdmissionPath({
      name: data.name,
      description: data.description,
      startDate,
      endDate,
      status: data.status ?? 'INACTIVE',
      registrationFieldsConfigId: fieldConfig.id,
    });

    return { message: 'Admission path created', data: path };
  }

  async updateAdmissionPath(
    id: number,
    data: {
      name?: string;
      description?: string;
      startDate?: string;
      endDate?: string;
      status?: string;
    },
  ): Promise<any> {
    const existing = await admissionPathRepository.findAdmissionPathById(id);
    if (!existing) {
      const error = new Error('Admission path not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const updatePayload: any = {};
    if (data.name !== undefined) updatePayload.name = data.name;
    if (data.description !== undefined)
      updatePayload.description = data.description;
    if (data.status !== undefined) {
      if (!['ACTIVE', 'INACTIVE'].includes(data.status)) {
        const error = new Error('status must be ACTIVE or INACTIVE');
        (error as any).statusCode = 400;
        throw error;
      }
      updatePayload.status = data.status;
    }
    if (data.startDate !== undefined) {
      const d = new Date(data.startDate);
      if (isNaN(d.getTime())) {
        const error = new Error('Invalid startDate');
        (error as any).statusCode = 400;
        throw error;
      }
      updatePayload.startDate = d;
    }
    if (data.endDate !== undefined) {
      const d = new Date(data.endDate);
      if (isNaN(d.getTime())) {
        const error = new Error('Invalid endDate');
        (error as any).statusCode = 400;
        throw error;
      }
      updatePayload.endDate = d;
    }

    const updated = await admissionPathRepository.updateAdmissionPath(
      id,
      updatePayload,
    );
    return { message: 'Admission path updated', data: updated };
  }

  async deleteAdmissionPath(id: number): Promise<any> {
    const existing = await admissionPathRepository.findAdmissionPathById(id);
    if (!existing) {
      const error = new Error('Admission path not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const enrollments = await admissionPathRepository.countEnrollments(id);
    if (enrollments > 0) {
      const error = new Error(
        `Cannot delete: ${enrollments} student(s) have selected this path`,
      );
      (error as any).statusCode = 409;
      throw error;
    }

    await admissionPathRepository.deleteAdmissionPath(id);
    return { message: 'Admission path deleted' };
  }

  async patchAdmissionPathStatus(
    id: number,
    status: string,
  ): Promise<any> {
    if (!['ACTIVE', 'INACTIVE'].includes(status)) {
      const error = new Error('status must be ACTIVE or INACTIVE');
      (error as any).statusCode = 400;
      throw error;
    }

    const existing = await admissionPathRepository.findAdmissionPathById(id);
    if (!existing) {
      const error = new Error('Admission path not found');
      (error as any).statusCode = 404;
      throw error;
    }

    const updated = await admissionPathRepository.updateAdmissionPath(id, {
      status,
    });
    return { message: `Admission path status set to ${status}`, data: updated };
  }
}

export default new AdmissionPathService();
