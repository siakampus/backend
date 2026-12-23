/**
 * studentIdentifier
 * -----------------
 * Utilitas untuk menurunkan NIM (Nomor Induk Mahasiswa) dan nomor
 * Virtual Account (VA) pembayaran UKT dari data mahasiswa yang sudah ada
 * di database — TANPA menambah kolom baru / migration.
 *
 * Kesepakatan format (mengikuti pola NIM universitas pada umumnya):
 *
 *   NIM = [Tahun Masuk (2)] [Kode Fakultas (1)] [Kode Prodi (2)] [Nomor Urut (4)]
 *   contoh: 22 1 01 0007  ->  "2210010007"
 *
 *   - Tahun Masuk : 2 digit terakhir angkatan (Student.studentDate, mis. 2022 -> "22")
 *   - Kode Fakultas: Faculty.id di-pad 1 digit (fallback "0" jika tak ada)
 *   - Kode Prodi   : Major.id di-pad 2 digit (fallback "00" jika tak ada)
 *   - Nomor Urut   : Student.id (unique id) di-pad 4 digit
 *
 * Virtual Account:
 *
 *   VA = [Prefix Bank/Kampus] + [unique id mahasiswa]
 *   contoh: 8808 + 0000000007  ->  "88080000000007"
 *
 *   Digit-digit TERAKHIR VA adalah unique id mahasiswa (Student.id), sehingga
 *   sebuah pembayaran yang masuk dapat ditelusuri balik ke mahasiswa dengan
 *   membaca ekor VA. Lihat parseStudentIdFromVirtualAccount().
 */

/** Prefix Virtual Account kampus (biller code). Bisa dipindah ke ENV bila perlu. */
export const VA_PREFIX = process.env.PAYMENT_VA_PREFIX || '8808';

/** Panjang bagian unique-id pada ekor Virtual Account. */
export const VA_ID_LENGTH = 10;

export interface StudentIdentitySource {
  /** Student.id — unique id, menjadi nomor urut NIM dan ekor VA. */
  id: number;
  /** Student.studentDate — angkatan / tahun masuk (mis. 2022 atau 22). */
  studentDate?: number | null;
  /** Faculty.id — sumber kode fakultas. */
  facultyId?: number | null;
  /** Major.id — sumber kode program studi. */
  majorId?: number | null;
}

function pad(value: number, length: number): string {
  return String(Math.abs(value)).padStart(length, '0').slice(-length);
}

/** Ambil 2 digit tahun masuk dari angkatan (2022 -> "22", 22 -> "22"). */
export function formatEntryYear(studentDate?: number | null): string {
  if (studentDate == null) return '00';
  const s = String(Math.abs(studentDate));
  return s.length >= 4 ? s.slice(2, 4) : pad(Number(s), 2);
}

/**
 * Bangun NIM dari komponen identitas mahasiswa.
 * Nomor urut diturunkan langsung dari unique id (Student.id).
 */
export function buildNim(source: StudentIdentitySource): string {
  const year = formatEntryYear(source.studentDate);
  const faculty = pad(source.facultyId ?? 0, 1);
  const major = pad(source.majorId ?? 0, 2);
  const sequence = pad(source.id, 4);
  return `${year}${faculty}${major}${sequence}`;
}

/**
 * Bangun nomor Virtual Account. Digit terakhir (VA_ID_LENGTH digit) adalah
 * unique id mahasiswa, sehingga pembayaran dapat ditelusuri balik ke mahasiswa.
 */
export function buildVirtualAccount(studentId: number): string {
  return `${VA_PREFIX}${pad(studentId, VA_ID_LENGTH)}`;
}

/**
 * Kebalikan dari buildVirtualAccount: ambil unique id mahasiswa dari nomor VA.
 * Mengembalikan null bila format tidak dikenali.
 */
export function parseStudentIdFromVirtualAccount(virtualAccount: string): number | null {
  if (!virtualAccount) return null;
  const digits = virtualAccount.replace(/\D/g, '');
  if (digits.length <= VA_PREFIX.length) return null;
  const tail = digits.slice(-VA_ID_LENGTH);
  const id = Number(tail);
  return Number.isFinite(id) && id > 0 ? id : null;
}

export const BANK_VA_PREFIXES = {
  MANDIRI: '88888',
  BNI: '98888',
  BRI: '10777',
  BSI: '900',
  BTN: '99000',
  BCA: '12345',
} as const;

export function buildBankVirtualAccount(nimOrStudentId: string | number, bankCode = 'MANDIRI'): string {
  const clean = String(nimOrStudentId).replace(/\D/g, '');
  const prefix = (BANK_VA_PREFIXES as Record<string, string>)[bankCode.toUpperCase()] || BANK_VA_PREFIXES.MANDIRI;
  return `${prefix}${clean}`;
}

/** Bentuk objek identitas lengkap untuk dipakai controller / response API. */
export function buildStudentPaymentIdentity(source: StudentIdentitySource) {
  const nim = buildNim(source);
  return {
    studentId: source.id,
    nim,
    virtualAccount: buildBankVirtualAccount(nim, 'MANDIRI'),
    virtualAccounts: {
      mandiri: buildBankVirtualAccount(nim, 'MANDIRI'),
      bni: buildBankVirtualAccount(nim, 'BNI'),
      bri: buildBankVirtualAccount(nim, 'BRI'),
      bsi: buildBankVirtualAccount(nim, 'BSI'),
      btn: buildBankVirtualAccount(nim, 'BTN'),
      bca: buildBankVirtualAccount(nim, 'BCA'),
    },
  };
}
