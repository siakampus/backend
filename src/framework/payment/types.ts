/**
 * Payment Framework Types
 * Virtual Account (VA) based payment system for Universitas Gadjah Nusantara (UGN)
 * Designed following university standards (like UGM Simaster).
 */

export type PaymentBankCode = 'MANDIRI' | 'BNI' | 'BRI' | 'BSI' | 'BTN' | 'BCA';

export interface BankInstruction {
  channel: 'ATM' | 'MBANKING' | 'IBANKING' | 'TELLER';
  title: string;
  steps: string[];
}

export interface BankConfig {
  code: PaymentBankCode;
  name: string;
  shortName: string;
  billerCode?: string; // e.g. 88888 for Mandiri
  prefix: string; // e.g. 88888 for Mandiri, 98888 for BNI, 10777 for BRI
  color: string;
  badgeBg: string;
  instructions: BankInstruction[];
}

export interface VirtualAccountDetails {
  bankCode: PaymentBankCode;
  bankName: string;
  prefix: string;
  nim: string;
  vaNumber: string;
  studentName: string;
  majorName: string;
  facultyName: string;
  billId: number;
  billName: string;
  amount: number;
  academicTermName: string;
  status: 'UNPAID' | 'PENDING' | 'VERIFIED' | 'PAID';
  expiryDate: string;
  instructions: BankInstruction[];
}

export interface PaymentExecutionResult {
  success: boolean;
  transactionId: number;
  transactionNumber: string;
  billId: number;
  billName: string;
  amount: number;
  vaNumber: string;
  bankCode: PaymentBankCode;
  bankName: string;
  paidAt: string;
  status: 'VERIFIED' | 'PAID';
  receiptUrl?: string;
  registrationUpdated: boolean;
  message: string;
}

export interface BuktiRegistrasiData {
  nomorBukti: string;
  tanggalCetak: string;
  identitasMahasiswa: {
    nama: string;
    nim: string;
    fakultas: string;
    programStudi: string;
    jenjang: string;
    angkatan: string;
    statusAkademik: string;
  };
  rincianPembayaran: {
    billId: number;
    posTagihan: string;
    semester: string;
    tahunAkademik: string;
    bank: string;
    nomorVirtualAccount: string;
    nomorTransaksi: string;
    tanggalBayar: string;
    jumlahBayar: number;
    jumlahBayarFormatted: string;
    terbilang: string;
    status: string;
  };
  hakAkademik: string;
  verifikasi: {
    kodeKeamanan: string;
    qrData: string;
    tandaTangan: string;
  };
}

export interface StudentRegistrationHistoryItem {
  academicTermId: number;
  academicTermName: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  registrationStatus: 'AKTIF' | 'BELUM_HEREGISTRASI' | 'CUTI';
  krs: {
    id: number | null;
    status: string;
    totalCredits: number;
  };
  bill: {
    id: number;
    name: string;
    status: string;
    amount: number;
    amountFormatted: string;
    virtualAccount: string;
    bankCode: string;
    bankName: string;
    paidAt: string | null;
    transactionNumber: string | null;
  } | null;
  canPrintReceipt: boolean;
}
