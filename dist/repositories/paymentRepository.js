import prisma from '../utils/prisma.js';
class PaymentRepository {
    async findBillByNameAndUserId(billName, userId) {
        return await prisma.bill.findFirst({
            where: {
                name: billName,
                userId: userId,
            },
            include: {
                payments: {
                    orderBy: { createdAt: 'desc' },
                },
            },
        });
    }
    async findBillByAdmissionPathAndUser(billName, userId) {
        return await prisma.bill.findFirst({
            where: {
                name: billName,
                userId: userId,
            },
            include: {
                payments: {
                    orderBy: { createdAt: 'desc' },
                },
            },
        });
    }
    async validateUserAdmissionPath(userId, admissionPathId) {
        return await prisma.userAdmissionHistory.findFirst({
            where: {
                userId: userId,
                admissionPathId: admissionPathId,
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
    async createPayment(data) {
        return await prisma.payment.create({
            data,
            include: {
                bill: true,
            },
        });
    }
    async updateBillStatus(billId, status) {
        return await prisma.bill.update({
            where: { id: billId },
            data: { status },
        });
    }
    async findAllPayments(filters = {}) {
        const where = {};
        if (filters.billName) {
            where.bill = { name: filters.billName };
        }
        if (filters.status) {
            where.bill = { ...where.bill, status: filters.status };
        }
        return await prisma.payment.findMany({
            where,
            include: {
                bill: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async findPaymentById(paymentId) {
        return await prisma.payment.findUnique({
            where: { id: paymentId },
            include: {
                bill: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });
    }
    async updatePaymentStatus(paymentId, adminId) {
        return await prisma.payment.update({
            where: { id: paymentId },
            data: {
                updatedBy: adminId,
            },
            include: {
                bill: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                            },
                        },
                    },
                },
            },
        });
    }
}
export default new PaymentRepository();
