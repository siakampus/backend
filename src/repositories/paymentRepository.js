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
}

export default new PaymentRepository();
