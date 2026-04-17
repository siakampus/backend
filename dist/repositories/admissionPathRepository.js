import prisma from '../utils/prisma.js';
class AdmissionPathRepository {
    async findActiveAdmissionPaths() {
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
        });
    }
    async findAdmissionPathById(id) {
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
        });
    }
    async findUserAdmissionHistory(userId) {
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
    async createUserAdmissionHistory(data) {
        return await prisma.userAdmissionHistory.create({
            data: {
                admissionPathId: data.admissionPathId,
                userId: data.userId,
                ...(data.registrationId !== undefined ? { registrationId: data.registrationId } : {}),
                admissionDate: data.admissionDate,
            },
            include: {
                admissionPath: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });
    }
    async findAllAdmissionPaths(skip, take) {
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
        return { paths: paths, total };
    }
}
export default new AdmissionPathRepository();
