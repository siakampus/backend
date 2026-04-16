import prisma from '../utils/prisma.js';
class RegistrationRepository {
    async findRegistrations({ skip, take, filters, }) {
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
        return registrations.filter((reg) => reg.registrationData && reg.registrationData.length > 0);
    }
    async countRegistrations({ filters, }) {
        const where = {};
        if (filters.status) {
            where.status = filters.status;
        }
        return await prisma.registration.count({ where });
    }
    async findRegistrationById(registrationId) {
        return await prisma.registration.findUnique({
            where: { id: registrationId },
            include: {
                registrationData: true,
            },
        });
    }
    async findRegistrationsByIds(ids) {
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
    async findLatestRegistrationDataById(registrationId) {
        return await prisma.registrationData.findFirst({
            where: { registrationId },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
    async updateRegistrationDataFeedback(id, feedback, feedbackBy) {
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
    async findRegistrationForResult(registrationId) {
        return await prisma.registration.findUnique({
            where: { id: registrationId },
            select: {
                id: true,
                status: true,
                isLocked: true,
            },
        });
    }
    async updateRegistrationStatus(registrationId, status) {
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
    async lockRegistrations(ids) {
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
    async findRegistrationByUserId(userId) {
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
    async unlockRegistration(userId) {
        return await prisma.registration.update({
            where: { userId },
            data: { isLocked: false },
            select: {
                isLocked: true,
                isPersonalDataLocked: true,
            },
        });
    }
    async unlockPersonalData(userId) {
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
