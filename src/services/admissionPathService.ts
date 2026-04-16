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
}

export default new AdmissionPathService();
