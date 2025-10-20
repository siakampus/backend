import { AppError } from './errorHandler.js';

export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  if (req.user.role !== 'admin') {
    throw new AppError('Admin access required', 403);
  }

  next();
};
import prisma from '../utils/prisma.js';

class RegistrationRepository {
  async findRegistrations({ skip, take, filters }) {
    const where = {};
    const dataWhere = {};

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
        data: {
          where: dataWhere,
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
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

    return registrations.filter((reg) => reg.data.length > 0);
  }

  async countRegistrations({ filters }) {
    const where = {};

    if (filters.status) {
      where.status = filters.status;
    }

    return await prisma.registration.count({ where });
  }
}

export default new RegistrationRepository();

