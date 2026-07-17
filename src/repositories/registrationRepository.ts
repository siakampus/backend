import prisma from '../utils/prisma.js';

interface RegistrationFilters {
  status?: string;
  programChoice1Faculty?: string;
}

interface FindRegistrationsOptions {
  skip: number;
  take: number;
  filters: RegistrationFilters;
}

interface RegistrationDataSelect {
  fullName: string;
  nik: string | null;
  dateOfBirth: Date | null;
  gender: string | null;
  programChoice1Faculty: string | null;
  programChoice1Major: string | null;
  feedback: string | null;
  createdAt: Date;
}

interface Registration {
  id: number;
  userId: number;
  isLocked: boolean;
  isValidated: boolean;
  status: string;
  registrationData?: RegistrationDataSelect[];
}

interface RegistrationResult {
  id: number;
  status: string;
  isLocked: boolean;
}

class RegistrationRepository {
  async findRegistrations({
    skip,
    take,
    filters,
  }: FindRegistrationsOptions): Promise<Registration[]> {
    const where: any = {};
    const dataWhere: any = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.programChoice1Faculty) {
      dataWhere.programChoice1Faculty = filters.programChoice1Faculty;
    }

    const registrations = await prisma.registration.findMany({
      where,
      skip,
      take,
      include: {
        registrationData: {
          where: dataWhere,
          select: {
            fullName: true,
            nik: true,
            dateOfBirth: true,
            gender: true,
            programChoice1Faculty: true,
            programChoice1Major: true,
            feedback: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        id: 'desc',
      },
    });

    return registrations.filter(
      (reg) => reg.registrationData && reg.registrationData.length > 0,
    ) as Registration[];
  }

  async countRegistrations({
    filters,
  }: {
    filters: RegistrationFilters;
  }): Promise<number> {
    const where: any = {};

    if (filters.status) {
      where.status = filters.status;
    }

    return await prisma.registration.count({ where });
  }

  async findRegistrationById(registrationId: number): Promise<any> {
    return await prisma.registration.findUnique({
      where: { id: registrationId },
      include: {
        registrationData: true,
      },
    });
  }

  async findRegistrationsByIds(ids: number[]): Promise<RegistrationResult[]> {
    return await prisma.registration.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      select: {
        id: true,
        isLocked: true,
        status: true,
      },
    });
  }

  async findLatestRegistrationDataById(registrationId: number): Promise<any> {
    return await prisma.registrationData.findFirst({
      where: { registrationId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async updateRegistrationDataFeedback(
    id: number,
    feedback: string,
    feedbackBy: number,
  ): Promise<any> {
    return await prisma.registrationData.update({
      where: { id },
      data: {
        feedback,
        feedbackBy,
      },
      select: {
        id: true,
        feedback: true,
        feedbackBy: true,
        registrationId: true,
        feedbackUser: {
          select: {
            email: true,
          },
        },
      },
    });
  }

  async findRegistrationForResult(
    registrationId: number,
  ): Promise<RegistrationResult | null> {
    return await prisma.registration.findUnique({
      where: { id: registrationId },
      select: {
        id: true,
        status: true,
        isLocked: true,
      },
    });
  }

  async updateRegistrationStatus(
    registrationId: number,
    status: string,
  ): Promise<any> {
    return await prisma.registration.update({
      where: { id: registrationId },
      data: {
        status,
      },
      select: {
        id: true,
        status: true,
      },
    });
  }

  async lockRegistrations(ids: number[]): Promise<number> {
    const result = await prisma.registration.updateMany({
      where: {
        id: {
          in: ids,
        },
      },
      data: {
        isLocked: true,
      },
    });
    return result.count;
  }

  async findRegistrationByUserId(userId: number): Promise<any> {
    return await prisma.registration.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        isLocked: true,
        isPersonalDataLocked: true,
      },
    });
  }

  async unlockRegistration(userId: number): Promise<any> {
    return await prisma.registration.update({
      where: { userId },
      data: { isLocked: false },
      select: {
        isLocked: true,
        isPersonalDataLocked: true,
      },
    });
  }

  async unlockPersonalData(userId: number): Promise<any> {
    return await prisma.registration.update({
      where: { userId },
      data: { isPersonalDataLocked: false },
      select: {
        isLocked: true,
        isPersonalDataLocked: true,
      },
    });
  }
}

export default new RegistrationRepository();
