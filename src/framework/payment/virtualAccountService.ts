import prisma from '../../utils/prisma.js';
import { PaymentStatus } from '../../enums/PaymentStatus.js';
import {
  BankConfig,
  BuktiRegistrasiData,
  PaymentBankCode,
  PaymentExecutionResult,
  StudentRegistrationHistoryItem,
  VirtualAccountDetails,
} from './types.js';
import {
  getAllBankAdapters,
  getBankAdapter,
  findAdapterByVaNumber,
} from './bankAdapters.js';

// Number to Indonesian words converter for official receipts (Terbilang)
function terbilangRupiah(n: number): string {
  const bilangan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];

  function toWords(num: number): string {
    if (num < 12) return bilangan[num];
    if (num < 20) return toWords(num - 10) + ' Belas';
    if (num < 100)
      return (
        bilangan[Math.floor(num / 10)] +
        ' Puluh ' +
        (num % 10 !== 0 ? bilangan[num % 10] : '')
      );
    if (num < 200) return 'Seratus ' + toWords(num - 100);
    if (num < 1000)
      return (
        bilangan[Math.floor(num / 100)] +
        ' Ratus ' +
        (num % 100 !== 0 ? toWords(num % 100) : '')
      );
    if (num < 2000) return 'Seribu ' + toWords(num - 1000);
    if (num < 1000000)
      return (
        toWords(Math.floor(num / 1000)) +
        ' Ribu ' +
        (num % 1000 !== 0 ? toWords(num % 1000) : '')
      );
    if (num < 1000000000)
      return (
        toWords(Math.floor(num / 1000000)) +
        ' Juta ' +
        (num % 1000000 !== 0 ? toWords(num % 1000000) : '')
      );
    if (num < 1000000000000)
      return (
        toWords(Math.floor(num / 1000000000)) +
        ' Miliar ' +
        (num % 1000000000 !== 0 ? toWords(num % 1000000000) : '')
      );
    return String(num);
  }

  const rounded = Math.round(Math.abs(n));
  if (rounded === 0) return 'Nol Rupiah';
  return `${toWords(rounded).trim()} Rupiah`;
}

class VirtualAccountService {
  /**
   * Resolve user identity: Student (with NIM) or Candidate (with Registration Number)
   */
  async resolveStudentIdentity(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        registrationData: true,
      },
    });

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }

    // Try finding associated Student record
    const student = await prisma.student.findFirst({
      where: {
        OR: [
          { userId },
          { createdBy: userId },
          { studentDataId: String(userId) },
        ],
        recordStatus: 'active',
      },
      include: {
        major: {
          include: {
            department: {
              include: {
                faculty: true,
              },
            },
          },
        },
      },
    });

    const fullName =
      user.registrationData?.fullName ||
      (user as any).name ||
      `Mahasiswa UGN #${user.id}`;

    let nim = '';
    let majorName = student?.major?.name || user.registrationData?.program || 'Teknik Informatika';
    let facultyName =
      student?.major?.department?.faculty?.name ||
      user.registrationData?.faculty ||
      'Fakultas Teknik';

    if (student) {
      // If studentDataId has a valid NIM (>= 6 digits), use it
      if (student.studentDataId && student.studentDataId.replace(/\D/g, '').length >= 6) {
        nim = student.studentDataId.replace(/\D/g, '');
      } else {
        // Generate proper canonical NIM: [Year: 2026] + [zero-padded user/student ID: 4 digits]
        // Example: 20260003
        nim = `2026${String(student.id || user.id).padStart(4, '0')}`;
        // Persist NIM to studentDataId
        await prisma.student.update({
          where: { id: student.id },
          data: { studentDataId: nim },
        });
      }
    } else {
      // Prospective student / candidate registration number (8 digits)
      nim = `2501${String(user.id).padStart(4, '0')}`;
    }

    const defaultTuition = student ? 5000000 : 500000;
    const amount = user.registrationData?.tuitionFee
      ? Math.round(user.registrationData.tuitionFee)
      : defaultTuition;

    return {
      userId: user.id,
      studentId: student?.id || null,
      isStudent: Boolean(student) || user.role === 'student',
      nim,
      fullName,
      majorName,
      facultyName,
      angkatan: '2026',
      amount,
    };
  }

  /**
   * Get active academic term
   */
  async getActiveAcademicTerm() {
    let term = await prisma.academicTerm.findFirst({
      where: { isActive: true },
      orderBy: { startDate: 'desc' },
    });

    if (!term) {
      term = await prisma.academicTerm.findFirst({
        orderBy: { startDate: 'desc' },
      });
    }

    if (!term) {
      // Fallback term
      return {
        id: 1,
        name: 'Semester Genap 2025/2026',
        startDate: new Date('2026-02-01'),
        endDate: new Date('2026-07-31'),
        isActive: true,
      };
    }

    return term;
  }

  /**
   * Find or create active bill for user
   */
  async getOrCreateActiveBill(userId: number) {
    const identity = await this.resolveStudentIdentity(userId);
    const activeTerm = await this.getActiveAcademicTerm();

    // 1. Look for unpaid active bill
    let bill = await prisma.bill.findFirst({
      where: {
        userId,
        recordStatus: 'active',
        status: { in: [PaymentStatus.UNPAID, PaymentStatus.PENDING_VERIFICATION, 'UNPAID', 'PENDING'] },
      },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 2. If no unpaid bill, check if there is an existing bill for this term
    if (!bill) {
      const termBillName = identity.isStudent
        ? `UKT - ${activeTerm.name}`
        : 'Biaya Pendaftaran Mahasiswa Baru';

      bill = await prisma.bill.findFirst({
        where: {
          userId,
          recordStatus: 'active',
          name: { contains: activeTerm.name, mode: 'insensitive' },
        },
        include: {
          payments: {
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 3. If still no bill, create one for the student!
      if (!bill) {
        bill = await prisma.bill.create({
          data: {
            userId,
            name: termBillName,
            status: PaymentStatus.UNPAID,
            createdBy: userId,
            updatedBy: userId,
            recordStatus: 'active',
          },
          include: {
            payments: true,
          },
        });
      }
    }

    return { bill, identity, activeTerm };
  }

  /**
   * Get all partner bank configurations
   */
  getAvailableBanks(): BankConfig[] {
    return getAllBankAdapters().map((adapter) => adapter.getConfig());
  }

  /**
   * Generate Virtual Account details for all supported banks based on student NIM
   */
  async getStudentVirtualAccounts(userId: number, billId?: number): Promise<{
    studentIdentity: {
      fullName: string;
      nim: string;
      majorName: string;
      facultyName: string;
      isStudent: boolean;
    };
    bill: {
      id: number;
      name: string;
      status: string;
      amount: number;
      amountFormatted: string;
      isVerified: boolean;
      academicTermName: string;
      deadline: string;
    };
    virtualAccounts: VirtualAccountDetails[];
  }> {
    const { bill, identity, activeTerm } = await this.getOrCreateActiveBill(userId);

    // If specific bill requested
    let targetBill = bill;
    if (billId && billId !== bill.id) {
      const found = await prisma.bill.findFirst({
        where: { id: billId, userId, recordStatus: 'active' },
        include: { payments: { orderBy: { createdAt: 'desc' } } },
      });
      if (found) targetBill = found;
    }

    const adapters = getAllBankAdapters();
    const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const deadlineFormatted = new Date(
      activeTerm.endDate || expiryDate,
    ).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const isVerified =
      targetBill.status === PaymentStatus.VERIFIED ||
      targetBill.status === 'PAID' ||
      targetBill.status === 'VERIFIED';

    const virtualAccounts: VirtualAccountDetails[] = adapters.map((adapter) => {
      const vaNumber = adapter.generateVirtualAccount(identity.nim);
      return {
        bankCode: adapter.code,
        bankName: adapter.name,
        prefix: adapter.prefix,
        nim: identity.nim,
        vaNumber,
        studentName: identity.fullName,
        majorName: identity.majorName,
        facultyName: identity.facultyName,
        billId: targetBill.id,
        billName: targetBill.name,
        amount: identity.amount,
        academicTermName: activeTerm.name,
        status: isVerified ? 'PAID' : 'UNPAID',
        expiryDate,
        instructions: adapter.getConfig().instructions,
      };
    });

    return {
      studentIdentity: {
        fullName: identity.fullName,
        nim: identity.nim,
        majorName: identity.majorName,
        facultyName: identity.facultyName,
        isStudent: identity.isStudent,
      },
      bill: {
        id: targetBill.id,
        name: targetBill.name,
        status: targetBill.status,
        amount: identity.amount,
        amountFormatted: `Rp ${identity.amount.toLocaleString('id-ID')}`,
        isVerified,
        academicTermName: activeTerm.name,
        deadline: `${deadlineFormatted}, 23:59 WIB`,
      },
      virtualAccounts,
    };
  }

  /**
   * Bank VA Inquiry
   * Simulates ATM / Mobile Banking inquiry when user enters VA Number
   */
  async inquiryByVa(vaNumber: string) {
    const match = findAdapterByVaNumber(vaNumber);
    if (!match) {
      throw new Error(`Nomor Virtual Account '${vaNumber}' tidak dikenali oleh bank mitra manapun.`);
    }

    const { adapter, identifier } = match;

    // Look up student by studentDataId (NIM) or userId
    let student = await prisma.student.findFirst({
      where: {
        OR: [
          { studentDataId: identifier },
          { studentDataId: { contains: identifier } },
        ],
        recordStatus: 'active',
      },
      include: {
        major: {
          include: { department: { include: { faculty: true } } },
        },
        creator: { include: { registrationData: true } },
        user: { include: { registrationData: true } },
      },
    });

    let targetUserId: number;
    let fullName: string;
    let majorName: string;
    let facultyName: string;
    let nim = identifier;

    if (student) {
      targetUserId = student.userId || student.createdBy;
      const reg = student.user?.registrationData || student.creator?.registrationData;
      fullName = reg?.fullName || `Mahasiswa NIM ${identifier}`;
      majorName = student.major?.name || 'Teknik Informatika';
      facultyName = student.major?.department?.faculty?.name || 'Fakultas Teknik';
    } else {
      // Try finding by user ID directly
      const numericId = parseInt(identifier.replace(/^2501|^2026/, ''), 10);
      const user = await prisma.user.findFirst({
        where: {
          OR: [{ id: numericId || -1 }, { id: parseInt(identifier, 10) || -1 }],
        },
        include: { registrationData: true },
      });

      if (!user) {
        throw new Error(
          `Data mahasiswa dengan NIM / Identitas '${identifier}' tidak ditemukan dalam sistem.`,
        );
      }

      targetUserId = user.id;
      fullName = user.registrationData?.fullName || `Calon Mahasiswa #${user.id}`;
      majorName = user.registrationData?.program || 'Teknik Informatika';
      facultyName = user.registrationData?.faculty || 'Fakultas Teknik';
    }

    const { bill, activeTerm, identity } = await this.getOrCreateActiveBill(targetUserId);

    return {
      success: true,
      bank: adapter.getConfig(),
      vaNumber,
      nim,
      studentName: fullName,
      majorName,
      facultyName,
      billId: bill.id,
      billName: bill.name,
      academicTerm: activeTerm.name,
      amount: identity.amount,
      amountFormatted: `Rp ${identity.amount.toLocaleString('id-ID')}`,
      status: bill.status,
      isPaid: bill.status === PaymentStatus.VERIFIED || bill.status === 'PAID',
    };
  }

  /**
   * Process payment via Virtual Account
   * Handles payment simulation or bank settlement callback.
   * Updates Bill to VERIFIED, creates Payment record, activates Heregistrasi/KRS record.
   */
  async processPayment(params: {
    userId?: number;
    vaNumber: string;
    bankCode?: PaymentBankCode;
    billId?: number;
    amount?: number;
  }): Promise<PaymentExecutionResult> {
    const { vaNumber } = params;

    // Detect bank adapter
    const match = findAdapterByVaNumber(vaNumber);
    const adapter = match ? match.adapter : getBankAdapter(params.bankCode || 'MANDIRI');
    const bankCode = adapter.code;
    const bankName = adapter.name;

    let targetUserId = params.userId;

    if (!targetUserId && match) {
      const inquiry = await this.inquiryByVa(vaNumber);
      const student = await prisma.student.findFirst({
        where: { studentDataId: inquiry.nim },
      });
      if (student) targetUserId = student.userId || student.createdBy;
    }

    if (!targetUserId) {
      throw new Error('User ID tidak dapat ditemukan untuk memproses pembayaran.');
    }

    const identity = await this.resolveStudentIdentity(targetUserId);
    const activeTerm = await this.getActiveAcademicTerm();

    // Find bill
    let bill = params.billId
      ? await prisma.bill.findFirst({
          where: { id: params.billId, userId: targetUserId },
          include: { payments: true },
        })
      : null;

    if (!bill) {
      const activeData = await this.getOrCreateActiveBill(targetUserId);
      bill = activeData.bill;
    }

    const finalAmount = params.amount || identity.amount;
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(100000 + Math.random() * 900000);
    const transactionNumber = `TRX-UGN-${dateStr}-${randSuffix}`;

    // 1. Update Bill status to VERIFIED
    await prisma.bill.update({
      where: { id: bill.id },
      data: {
        status: PaymentStatus.VERIFIED,
        updatedBy: targetUserId,
      },
    });

    // 2. Create official Payment record
    const payment = await prisma.payment.create({
      data: {
        billId: bill.id,
        paymentProofFilePath: `VA-SETTLED:${bankCode}:${vaNumber}:${transactionNumber}`,
        paymentDate: now,
        createdBy: targetUserId,
        updatedBy: targetUserId,
        recordStatus: 'active',
      },
    });

    // 3. If user is student, activate or register their KRS for this term (Heregistrasi completion)
    let registrationUpdated = false;
    if (identity.isStudent && identity.studentId) {
      try {
        const existingKrs = await prisma.krs.findFirst({
          where: {
            studentId: identity.studentId,
            academicTermId: activeTerm.id,
          },
        });

        if (!existingKrs) {
          await prisma.krs.create({
            data: {
              studentId: identity.studentId,
              academicTermId: activeTerm.id,
              status: 'APPROVED',
              totalCredits: 0,
            },
          });
          registrationUpdated = true;
        } else if (existingKrs.status === 'DRAFT') {
          await prisma.krs.update({
            where: { id: existingKrs.id },
            data: { status: 'APPROVED' },
          });
          registrationUpdated = true;
        }
      } catch (krsErr) {
        console.warn('Could not auto-update KRS during payment:', krsErr);
      }
    }

    return {
      success: true,
      transactionId: payment.id,
      transactionNumber,
      billId: bill.id,
      billName: bill.name,
      amount: finalAmount,
      vaNumber,
      bankCode,
      bankName,
      paidAt: now.toISOString(),
      status: 'VERIFIED',
      receiptUrl: `/api/payment/receipt/${bill.id}`,
      registrationUpdated,
      message: `Pembayaran UKT via ${bankName} Virtual Account (${vaNumber}) berhasil diselesaikan. Status registrasi aktif.`,
    };
  }

  /**
   * Get official Bukti Registrasi / Payment Receipt data
   * Formatted identically to UGM Simaster official payment receipts.
   */
  async getBuktiRegistrasi(billId: number, requesterUserId: number, isAdmin: boolean = false): Promise<BuktiRegistrasiData> {
    const where: any = { id: billId, recordStatus: 'active' };
    if (!isAdmin) {
      where.userId = requesterUserId;
    }

    const bill = await prisma.bill.findFirst({
      where,
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!bill) {
      throw new Error(`Tagihan #${billId} tidak ditemukan.`);
    }

    // Always resolve the actual student who owns this bill
    const targetUserId = bill.userId;
    const identity = await this.resolveStudentIdentity(targetUserId);
    const activeTerm = await this.getActiveAcademicTerm();
    const latestPayment = bill.payments[0];

    const paymentDate = latestPayment?.paymentDate || latestPayment?.createdAt || new Date();
    const paidAt = new Date(paymentDate);

    // Extract transaction number and bank from payment proof if recorded
    let bankName = 'Bank Mandiri (Virtual Account)';
    let vaNumber = getBankAdapter('MANDIRI').generateVirtualAccount(identity.nim);
    let transactionNo = `TRX-UGN-${paidAt.toISOString().slice(0, 10).replace(/-/g, '')}-${bill.id.toString().padStart(6, '0')}`;

    if (latestPayment?.paymentProofFilePath) {
      if (latestPayment.paymentProofFilePath.startsWith('VA-SETTLED:')) {
        const parts = latestPayment.paymentProofFilePath.split(':');
        if (parts.length >= 4) {
          const bankCode = parts[1];
          vaNumber = parts[2];
          transactionNo = parts[3];
          const adapter = getBankAdapter(bankCode);
          bankName = `${adapter.name} (Virtual Account)`;
        }
      } else if (latestPayment.paymentProofFilePath.startsWith('MANUAL-')) {
        const parts = latestPayment.paymentProofFilePath.split(':');
        const method = parts[0].replace('MANUAL-', '');
        const note = parts.slice(1).join(':');
        if (method === 'CASH') {
          bankName = 'Loket Kasir Keuangan (Setoran Tunai)';
        } else if (method === 'BANK_TRANSFER') {
          bankName = 'Transfer Bank Manual';
        } else if (method === 'SCHOLARSHIP') {
          bankName = 'Beasiswa / KIP-Kuliah';
        } else {
          bankName = 'Rekonsiliasi Bank Offline';
        }
        transactionNo = note || `MANUAL-${bill.id}`;
      }
    }

    const nomorBukti = `REG-UGN-${paidAt.getFullYear()}/${String(paidAt.getMonth() + 1).padStart(2, '0')}-${String(bill.id).padStart(5, '0')}`;
    const amount = identity.amount;
    const terbilang = terbilangRupiah(amount);

    const formattedPaymentDate = paidAt.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }) + ' WIB';

    const tanggalCetakFormatted = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const isVerified =
      bill.status === PaymentStatus.VERIFIED ||
      bill.status === 'PAID' ||
      bill.status === 'VERIFIED';

    return {
      nomorBukti,
      tanggalCetak: tanggalCetakFormatted,
      identitasMahasiswa: {
        nama: identity.fullName,
        nim: identity.nim,
        fakultas: identity.facultyName,
        programStudi: identity.majorName,
        jenjang: 'Strata 1 (S1)',
        angkatan: identity.angkatan,
        statusAkademik: isVerified ? 'AKTIF' : 'BELUM AKTIF',
      },
      rincianPembayaran: {
        billId: bill.id,
        posTagihan: bill.name,
        semester: activeTerm.name,
        tahunAkademik: `${activeTerm.startDate.getFullYear()}/${activeTerm.endDate.getFullYear()}`,
        bank: bankName,
        nomorVirtualAccount: vaNumber,
        nomorTransaksi: transactionNo,
        tanggalBayar: formattedPaymentDate,
        jumlahBayar: amount,
        jumlahBayarFormatted: `Rp ${amount.toLocaleString('id-ID')}`,
        terbilang,
        status: isVerified ? 'LUNAS (TERVERIFIKASI)' : 'BELUM LUNAS',
      },
      hakAkademik: isVerified
        ? `Mahasiswa telah menyelesaikan pembayaran biaya pendidikan dan dinyatakan TERDAFTAR AKTIF untuk ${activeTerm.name}. Mahasiswa berhak melakukan pengisian dan pengesahan Kartu Rencana Studi (KRS).`
        : 'Mahasiswa belum menyelesaikan pembayaran biaya pendidikan untuk semester ini.',
      verifikasi: {
        kodeKeamanan: `SEC-${Buffer.from(`${identity.nim}-${bill.id}-${transactionNo}`).toString('hex').slice(0, 16).toUpperCase()}`,
        qrData: `UGN-VERIFIED|${nomorBukti}|NIM:${identity.nim}|BILL:${bill.id}|AMOUNT:${amount}|STATUS:LUNAS`,
        tandaTangan: 'Direktur Keuangan & Sistem Akademik UGN',
      },
    };
  }

  /**
   * Get complete student registration & heregistrasi history like in UGM Simaster
   */
  async getStudentRegistrationHistory(userId: number): Promise<StudentRegistrationHistoryItem[]> {
    const identity = await this.resolveStudentIdentity(userId);

    // Get all academic terms
    const terms = await prisma.academicTerm.findMany({
      orderBy: { startDate: 'desc' },
    });

    // Get all bills for this user
    const bills = await prisma.bill.findMany({
      where: { userId, recordStatus: 'active' },
      include: {
        payments: {
          where: { recordStatus: 'active' },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get all KRS for this student
    const krsRecords = identity.studentId
      ? await prisma.krs.findMany({
          where: { studentId: identity.studentId },
        })
      : [];

    const krsByTermId = new Map(krsRecords.map((k) => [k.academicTermId, k]));

    return terms.map((term) => {
      const termNameLower = term.name.toLowerCase();
      // Match bill by term name
      const matchingBill = bills.find((b) => b.name.toLowerCase().includes(termNameLower)) || null;

      const krs = krsByTermId.get(term.id) || null;
      const isPaid =
        matchingBill &&
        (matchingBill.status === PaymentStatus.VERIFIED ||
          matchingBill.status === 'PAID' ||
          matchingBill.status === 'VERIFIED');

      let registrationStatus: 'AKTIF' | 'BELUM_HEREGISTRASI' | 'CUTI' = 'BELUM_HEREGISTRASI';
      if (isPaid) {
        registrationStatus = 'AKTIF';
      }

      const defaultVa = getBankAdapter('MANDIRI').generateVirtualAccount(identity.nim);

      let txNumber: string | null = null;
      let paidAtStr: string | null = null;
      let bankCode = 'MANDIRI';
      let bankName = 'Bank Mandiri';

      if (matchingBill?.payments?.[0]) {
        const p = matchingBill.payments[0];
        paidAtStr = p.paymentDate.toISOString();
        if (p.paymentProofFilePath.startsWith('VA-SETTLED:')) {
          const parts = p.paymentProofFilePath.split(':');
          if (parts.length >= 4) {
            bankCode = parts[1];
            bankName = getBankAdapter(bankCode).name;
            txNumber = parts[3];
          }
        } else {
          txNumber = `TRX-MANUAL-${p.id}`;
        }
      }

      return {
        academicTermId: term.id,
        academicTermName: term.name,
        startDate: term.startDate.toISOString(),
        endDate: term.endDate.toISOString(),
        isActive: term.isActive,
        registrationStatus,
        krs: {
          id: krs?.id || null,
          status: krs?.status || (isPaid ? 'APPROVED' : 'BELUM_KRS'),
          totalCredits: krs?.totalCredits || 0,
        },
        bill: matchingBill
          ? {
              id: matchingBill.id,
              name: matchingBill.name,
              status: matchingBill.status,
              amount: identity.amount,
              amountFormatted: `Rp ${identity.amount.toLocaleString('id-ID')}`,
              virtualAccount: defaultVa,
              bankCode,
              bankName,
              paidAt: paidAtStr,
              transactionNumber: txNumber,
            }
          : null,
        canPrintReceipt: Boolean(isPaid && matchingBill),
      };
    });
  }
}

export default new VirtualAccountService();
export { VirtualAccountService };
