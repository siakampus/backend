import prisma from '../utils/prisma.js';

interface Bill {
  id: number;
  name: string;
  userId: number;
  status: string;
  payments: Array<{
    id: number;
    createdAt: Date;
    paymentDate: Date;
    paymentProofFilePath: string;
    paymentProofFileId: number | null;
  }>;
}

interface UserAdmissionPath {
  id: number;
  userId: number;
  admissionPathId: number;
  admissionPath: {
    id: number;
    name: string;
  };
}

interface Payment {
  id: number;
  billId: number;
  paymentProofFilePath: string;
  paymentProofFileId: number | null;
  paymentDate: Date;
  createdBy: number;
  updatedBy: number;
  recordStatus: string;
  bill: Bill;
}

interface CreatePaymentData {
  billId: number;
  paymentProofFilePath: string;
  paymentProofFileId?: number;
  paymentDate: Date;
  createdBy: number;
  updatedBy: number;
  recordStatus: string;
}

interface AllPaymentsFilters {
  billName?: string;
  status?: string;
}

class PaymentRepository {
  async findBillByNameAndUserId(
    billName: string,
    userId: number,
  ): Promise<Bill | null> {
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
    }) as unknown as Bill | null;
  }

  async findBillByAdmissionPathAndUser(
    billName: string,
    userId: number,
  ): Promise<Bill | null> {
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
    }) as unknown as Bill | null;
  }

  async validateUserAdmissionPath(
    userId: number,
    admissionPathId: number,
  ): Promise<UserAdmissionPath | null> {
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

  async createPayment(data: CreatePaymentData): Promise<Payment> {
    return await prisma.payment.create({
      data,
      include: {
        bill: true,
      },
    }) as unknown as Payment;
  }

  async updateBillStatus(billId: number, status: string): Promise<any> {
    return await prisma.bill.update({
      where: { id: billId },
      data: { status },
    });
  }

  async findAllPayments(filters: AllPaymentsFilters = {}): Promise<any[]> {
    const where: any = {};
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
                role: true,
                registrationData: {
                  select: {
                    fullName: true,
                    tuitionFee: true,
                  },
                },
                students: {
                  select: {
                    id: true,
                    studentDataId: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaymentById(paymentId: number): Promise<any> {
    return await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        bill: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                role: true,
                registrationData: {
                  select: {
                    fullName: true,
                    tuitionFee: true,
                  },
                },
                students: {
                  select: {
                    id: true,
                    studentDataId: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  async updatePaymentStatus(paymentId: number, adminId: number): Promise<any> {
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
