import prisma from '../utils/prisma.js';

interface AdmissionPath {
  id: number;
  name: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  status?: string;
}

interface UserAdmissionHistory {
  id: number;
  userId: number;
  admissionPathId: number;
  admissionPath: {
    id: number;
    name: string;
    description?: string | null;
  };
  registrationId?: number | null;
}

interface AdmissionPathData {
  id: number;
  name: string;
  description: string | null;
  status: string;
  startDate: Date;
  endDate: Date;
}

interface CreateUserAdmissionHistoryData {
  admissionPathId: number;
  userId: number;
  registrationId?: number;
  admissionDate: Date;
}

class AdmissionPathRepository {
  async findActiveAdmissionPaths(): Promise<AdmissionPath[]> {
    const now = new Date();
    return await prisma.admissionPath.findMany({
      where: {
        status: 'ACTIVE',
        startDate: { lte: now },
        endDate: { gte: now },
      },
      select: {
        id: true,
        name: true,
        description: true,
        startDate: true,
        endDate: true,
      },
    }) as unknown as AdmissionPath[];
  }

  async findAdmissionPathById(id: number): Promise<AdmissionPathData | null> {
    const now = new Date();
    return await prisma.admissionPath.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        startDate: true,
        endDate: true,
        status: true,
      },
    }) as AdmissionPathData | null;
  }

  async findUserAdmissionHistory(
    userId: number,
  ): Promise<UserAdmissionHistory | null> {
    return await prisma.userAdmissionHistory.findFirst({
      where: { userId },
      include: {
        admissionPath: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
      },
    });
  }

  async createUserAdmissionHistory(
    data: CreateUserAdmissionHistoryData,
  ): Promise<UserAdmissionHistory> {
    return await prisma.userAdmissionHistory.create({
      data: {
        admissionPathId: data.admissionPathId,
        userId: data.userId,
        ...(data.registrationId !== undefined ? { registrationId: data.registrationId } : {}),
        admissionDate: data.admissionDate,
      } as any,
      include: {
        admissionPath: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }) as unknown as UserAdmissionHistory;
  }

  async findAllAdmissionPaths(
    skip: number,
    take: number,
  ): Promise<{ paths: AdmissionPathData[]; total: number }> {
    const [paths, total] = await Promise.all([
      prisma.admissionPath.findMany({
        skip,
        take,
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          startDate: true,
          endDate: true,
        },
        orderBy: { id: 'desc' },
      }),
      prisma.admissionPath.count(),
    ]);

    return { paths: paths as unknown as AdmissionPathData[], total };
  }

  async createAdmissionPath(data: {
    name: string;
    description?: string;
    startDate: Date;
    endDate: Date;
    status: string;
    registrationFieldsConfigId: number;
  }): Promise<AdmissionPathData> {
    return await prisma.admissionPath.create({
      data,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        startDate: true,
        endDate: true,
      },
    }) as unknown as AdmissionPathData;
  }

  async updateAdmissionPath(
    id: number,
    data: {
      name?: string;
      description?: string;
      startDate?: Date;
      endDate?: Date;
      status?: string;
    },
  ): Promise<AdmissionPathData> {
    return await prisma.admissionPath.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        startDate: true,
        endDate: true,
      },
    }) as unknown as AdmissionPathData;
  }

  async deleteAdmissionPath(id: number): Promise<void> {
    await prisma.admissionPath.delete({ where: { id } });
  }

  async countEnrollments(id: number): Promise<number> {
    return await prisma.userAdmissionHistory.count({
      where: { admissionPathId: id },
    });
  }
}

export default new AdmissionPathRepository();
