import paymentRepository from '../repositories/paymentRepository.js';
import { PaymentStatus } from '../enums/PaymentStatus.js';
import prisma from '../utils/prisma.js';

interface AllPaymentsFilter {
  billName?: string;
  status?: string;
}

class AdminPaymentService {
  async getAllPayments(filters: AllPaymentsFilter): Promise<any[]> {
    return await paymentRepository.findAllPayments(filters);
  }

  async getPaymentById(paymentId: number): Promise<any> {
    const payment = await paymentRepository.findPaymentById(paymentId);

    if (!payment) {
      const error = new Error('Payment not found');
      (error as any).statusCode = 404;
      throw error;
    }

    return payment;
  }

  async confirmPayment(paymentId: number, adminId: number): Promise<any> {
    const payment = await paymentRepository.findPaymentById(paymentId);

    if (!payment) {
      const error = new Error('Payment not found');
      (error as any).statusCode = 404;
      throw error;
    }

    if (payment.bill.status === PaymentStatus.VERIFIED || payment.bill.status === 'PAID') {
      return payment;
    }

    await paymentRepository.updatePaymentStatus(paymentId, adminId);
    await paymentRepository.updateBillStatus(
      payment.billId,
      PaymentStatus.VERIFIED,
    );

    return await paymentRepository.findPaymentById(paymentId);
  }

  /**
   * Mark bill as paid/verified for testing purposes (bypass payment proof).
   * Creates or updates bill + payment record to VERIFIED status.
   */
  async markBillAsPaidForTesting(userId: number, adminId: number): Promise<any> {
    const prisma = (paymentRepository as any).prisma;
    
    // Find or create bill for this user
    let bill = await prisma.bill.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (!bill) {
      // Create new bill if none exists
      bill = await prisma.bill.create({
        data: {
          userId,
          name: 'Test Bill (Admin Override)',
          status: PaymentStatus.VERIFIED,
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
        },
      });
    } else {
      // Update existing bill to VERIFIED
      bill = await prisma.bill.update({
        where: { id: bill.id },
        data: {
          status: PaymentStatus.VERIFIED,
          updatedBy: adminId,
        },
      });
    }

    // Create dummy payment record if none exists
    let payment = await prisma.payment.findFirst({
      where: { billId: bill.id },
    });

    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          billId: bill.id,
          paymentProofFilePath: 'admin-override-testing',
          paymentDate: new Date(),
          createdBy: adminId,
          updatedBy: adminId,
          recordStatus: 'active',
        },
      });
    }

    return { 
      bill: {
        id: bill.id,
        name: bill.name,
        status: bill.status,
        userId: bill.userId,
      },
      payment: payment ? {
        id: payment.id,
        billId: payment.billId,
        paymentDate: payment.paymentDate,
      } : null,
      message: 'Bill marked as paid for testing' 
    };
  }

  /**
   * Record a manual payment (Cash, Bank Transfer, Scholarship, VA Reconcile)
   */
  async recordManualPayment(params: {
    billId: number;
    amount?: number;
    paymentMethod: string;
    paymentDate?: string | Date;
    referenceNote?: string;
    paymentProofFileId?: number | null;
    adminId: number;
  }): Promise<any> {
    const { billId, paymentMethod, paymentDate, referenceNote, paymentProofFileId, adminId } = params;

    const bill = await prisma.bill.findUnique({
      where: { id: billId },
      include: {
        user: {
          include: {
            registrationData: true,
            students: true,
          },
        },
      },
    });

    if (!bill) {
      const error = new Error('Tagihan tidak ditemukan');
      (error as any).statusCode = 404;
      throw error;
    }

    const payDate = paymentDate ? new Date(paymentDate) : new Date();
    const proofPath = `MANUAL-${(paymentMethod || 'CASH').toUpperCase()}:${referenceNote || 'Loket Keuangan Kampus'}`;

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        billId: bill.id,
        paymentProofFilePath: proofPath,
        paymentProofFileId: paymentProofFileId ? Number(paymentProofFileId) : null,
        paymentDate: payDate,
        createdBy: adminId,
        updatedBy: adminId,
        recordStatus: 'active',
      },
    });

    // Update bill status to VERIFIED
    await prisma.bill.update({
      where: { id: bill.id },
      data: {
        status: PaymentStatus.VERIFIED,
        updatedBy: adminId,
      },
    });

    // If student has KRS for active term, activate it
    const student = bill.user?.students?.[0];
    if (student) {
      await prisma.krs.updateMany({
        where: { studentId: student.id },
        data: { status: 'APPROVED' },
      });
    }

    return {
      success: true,
      message: 'Pembayaran berhasil dicatat dan diverifikasi.',
      payment,
      billId: bill.id,
      billName: bill.name,
    };
  }

  /**
   * Get unpaid or pending bills for manual payment modal dropdown
   */
  async getEligibleBills(): Promise<any[]> {
    const bills = await prisma.bill.findMany({
      where: {
        recordStatus: 'active',
        status: { in: [PaymentStatus.UNPAID, PaymentStatus.PENDING_VERIFICATION, 'UNPAID', 'PENDING'] },
      },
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
      orderBy: { createdAt: 'desc' },
    });

    return bills.map((bill: any) => {
      const user = bill.user || {};
      const student = user.students?.[0];
      const reg = user.registrationData;

      const studentName = reg?.fullName || (user.email ? user.email.split('@')[0] : 'Nama tidak tercatat');
      const nim = student?.studentDataId || (user.role === 'student' ? `2026${String(user.id).padStart(4, '0')}` : null);

      const isUkt = (bill.name || '').toLowerCase().includes('ukt');
      const amount = reg?.tuitionFee ? Math.round(reg.tuitionFee) : isUkt ? 5000000 : 500000;

      return {
        billId: bill.id,
        billName: bill.name,
        billStatus: bill.status,
        userId: user.id,
        userEmail: user.email,
        studentName,
        nim,
        amount,
        amountFormatted: `Rp ${amount.toLocaleString('id-ID')}`,
      };
    });
  }

  /**
   * Search students by name, email, or NIM
   */
  async searchStudents(query: string = ''): Promise<any[]> {
    const q = (query || '').trim().toLowerCase();
    const where: any = { 
      recordStatus: 'active',
      role: { in: ['student', 'user', 'guest'] },
    };

    if (q) {
      where.AND = [
        {
          OR: [
            { email: { contains: q, mode: 'insensitive' } },
            { registrationData: { fullName: { contains: q, mode: 'insensitive' } } },
            { students: { some: { studentDataId: { contains: q, mode: 'insensitive' } } } },
          ],
        },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: {
        registrationData: { select: { fullName: true, tuitionFee: true } },
        students: { select: { id: true, studentDataId: true } },
      },
      take: 25,
      orderBy: { id: 'desc' },
    });

    return users.map((u: any) => {
      const student = u.students?.[0];
      const nim = student?.studentDataId || (u.role === 'student' ? `2026${String(u.id).padStart(4, '0')}` : null);
      const name = u.registrationData?.fullName || (u.email ? u.email.split('@')[0] : 'Nama tidak tercatat');
      return {
        id: u.id,
        email: u.email,
        name,
        nim,
        role: u.role,
        tuitionFee: u.registrationData?.tuitionFee || 5000000,
      };
    });
  }

  /**
   * Create a new Heregistrasi UKT bill for a student
   */
  async createHeregistrasiBill(params: {
    userId: number;
    termName?: string;
    amount?: number;
    adminId: number;
  }): Promise<any> {
    const { userId, termName = 'Ganjil 2026/2027', amount = 5000000, adminId } = params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        registrationData: true,
        students: true,
      },
    });

    if (!user) {
      const error = new Error('Mahasiswa tidak ditemukan');
      (error as any).statusCode = 404;
      throw error;
    }

    const billName = `UKT - ${termName}`;

    // Check if a bill already exists for this term
    let existingBill = await prisma.bill.findFirst({
      where: {
        userId,
        name: billName,
        recordStatus: 'active',
      },
    });

    if (existingBill) {
      return {
        success: true,
        message: 'Tagihan untuk semester ini sudah ada.',
        bill: existingBill,
      };
    }

    // Create new bill
    const bill = await prisma.bill.create({
      data: {
        userId,
        name: billName,
        status: PaymentStatus.UNPAID,
        createdBy: adminId,
        updatedBy: adminId,
        recordStatus: 'active',
      },
    });

    return {
      success: true,
      message: 'Tagihan Heregistrasi berhasil dibuat.',
      bill,
    };
  }
}

export default new AdminPaymentService();
