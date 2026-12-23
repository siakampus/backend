import { BankConfig, BankInstruction, PaymentBankCode } from './types.js';

/**
 * Interface that all Bank Adapters must implement
 */
export interface IBankAdapter {
  code: PaymentBankCode;
  name: string;
  prefix: string;
  generateVirtualAccount(nimOrIdentifier: string): string;
  extractIdentifier(vaNumber: string): string | null;
  isValidVa(vaNumber: string): boolean;
  getConfig(): BankConfig;
}

/**
 * Base Bank Adapter
 */
abstract class BaseBankAdapter implements IBankAdapter {
  abstract code: PaymentBankCode;
  abstract name: string;
  abstract shortName: string;
  abstract prefix: string;
  billerCode?: string;
  abstract color: string;
  abstract badgeBg: string;
  abstract instructions: BankInstruction[];

  generateVirtualAccount(nimOrIdentifier: string): string {
    // Sanitize NIM or candidate identifier (digits only)
    const cleanId = String(nimOrIdentifier).replace(/\D/g, '');
    return `${this.prefix}${cleanId}`;
  }

  extractIdentifier(vaNumber: string): string | null {
    const cleanVa = String(vaNumber).replace(/\D/g, '');
    if (!cleanVa.startsWith(this.prefix)) {
      return null;
    }
    return cleanVa.slice(this.prefix.length);
  }

  isValidVa(vaNumber: string): boolean {
    const cleanVa = String(vaNumber).replace(/\D/g, '');
    return cleanVa.startsWith(this.prefix) && cleanVa.length > this.prefix.length;
  }

  getConfig(): BankConfig {
    return {
      code: this.code,
      name: this.name,
      shortName: this.shortName,
      billerCode: this.billerCode,
      prefix: this.prefix,
      color: this.color,
      badgeBg: this.badgeBg,
      instructions: this.instructions,
    };
  }
}

/**
 * Bank Mandiri Adapter
 * Like UGM: Biller Code 88888 + NIM
 */
export class MandiriAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'MANDIRI';
  name = 'Bank Mandiri';
  shortName = 'Mandiri';
  prefix = '88888';
  billerCode = '88888';
  color = '#003366';
  badgeBg = 'bg-blue-900';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: "Livin' by Mandiri (Mobile Banking)",
      steps: [
        "Buka aplikasi Livin' by Mandiri dan login ke akun Anda.",
        "Pilih menu 'Bayar' lalu pilih 'Pembayaran Baru'.",
        "Pilih 'Pendidikan' atau cari institusi 'Universitas Gadjah Nusantara' (Kode: 88888).",
        "Masukkan Nomor Virtual Account Anda (Prefix 88888 + NIM).",
        "Periksa konfirmasi data mahasiswa dan jumlah tagihan yang tampil di layar.",
        "Masukkan PIN Livin' Anda untuk menyelesaikan transaksi.",
        "Simpan bukti pembayaran atau unduh resi transfer elektronik.",
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM Mandiri',
      steps: [
        'Masukkan kartu ATM Mandiri dan ketik PIN Anda.',
        "Pilih menu 'Bayar/Beli' > 'Pendidikan'.",
        "Ketik Kode Perusahaan/Institusi UGN: '88888' lalu tekan Benar.",
        'Masukkan Nomor Virtual Account (88888 + NIM) Anda lalu tekan Benar.',
        'Pilih nomor tagihan yang akan dibayar jika diminta.',
        'Konfirmasi rincian pembayaran (Nama Mahasiswa, NIM, Nominal UKT) dan tekan Ya.',
        'Transaksi selesai. Ambil dan simpan struk ATM sebagai bukti pembayaran.',
      ],
    },
    {
      channel: 'IBANKING',
      title: 'Mandiri Internet Banking',
      steps: [
        'Login ke Mandiri Online / Internet Banking.',
        "Pilih menu 'Bayar' > 'Pendidikan'.",
        "Pilih rekening sumber dan penyedia jasa 'Universitas Gadjah Nusantara'.",
        'Masukkan Nomor Virtual Account lalu klik Lanjutkan.',
        'Periksa kembali data tagihan dan masukkan respon token PIN Mandiri.',
        'Cetak atau simpan bukti transaksi.',
      ],
    },
    {
      channel: 'TELLER',
      title: 'Kantor Cabang Bank Mandiri (Teller)',
      steps: [
        'Kunjungi kantor cabang Bank Mandiri terdekat.',
        'Ambil slip setoran/multipayment dan isi nama Universitas Gadjah Nusantara serta Nomor VA.',
        'Serahkan slip dan uang tunai/kartu debit kepada teller.',
        'Teller akan memvalidasi nama mahasiswa dan nominal tagihan.',
        'Terima slip tanda terima resmi bercap bank sebagai bukti bayar.',
      ],
    },
  ];
}

/**
 * Bank BNI Adapter
 * Like UGM: Prefix 98888 + NIM
 */
export class BniAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'BNI';
  name = 'Bank Negara Indonesia (BNI)';
  shortName = 'BNI';
  prefix = '98888';
  billerCode = '98888';
  color = '#E0592A';
  badgeBg = 'bg-orange-600';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: 'BNI Mobile Banking',
      steps: [
        'Buka BNI Mobile Banking dan masukkan User ID dan MPIN.',
        "Pilih menu 'Pembayaran' > 'Biaya Pendidikan'.",
        "Pilih jenis lembaga 'Pembayaran' dan institusi 'Universitas Gadjah Nusantara'.",
        'Ketik Nomor Virtual Account Billing (Prefix 98888 + NIM).',
        'Validasi data nama mahasiswa dan nominal tagihan UKT.',
        'Masukkan Password Transaksi dan tekan Lanjut.',
        'Simpan resi transaksi digital.',
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM BNI',
      steps: [
        'Masukkan kartu ATM BNI dan ketik PIN 6 digit Anda.',
        "Pilih 'Menu Lainnya' > 'Pembayaran' > 'Universitas' > 'Student Payment Center (SPC)'.",
        'Ketik kode lembaga UGN / masukkan Nomor VA (98888 + NIM).',
        'Periksa data rincian mahasiswa dan jumlah pembayaran.',
        "Pilih 'Ya' untuk memproses pembayaran.",
        'Simpan struk ATM bukti pembayaran.',
      ],
    },
    {
      channel: 'IBANKING',
      title: 'BNI Internet Banking',
      steps: [
        'Login ke BNI Internet Banking.',
        "Pilih menu 'Transaksi' > 'Pembayaran Tagihan' > 'Biaya Pendidikan'.",
        'Masukkan nomor Virtual Account BNI.',
        'Verifikasi tagihan dan masukkan kode BNI e-Secure.',
      ],
    },
    {
      channel: 'TELLER',
      title: 'Teller BNI',
      steps: [
        'Sampaikan ke Teller BNI ingin membayar UKT Universitas Gadjah Nusantara dengan SPC/VA.',
        'Sebutkan Nomor VA (98888 + NIM) dan nama Anda.',
        'Simpan struk validasi teller.',
      ],
    },
  ];
}

/**
 * Bank BRI Adapter (BRIVA)
 * Prefix 10777 + NIM
 */
export class BriAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'BRI';
  name = 'Bank Rakyat Indonesia (BRI)';
  shortName = 'BRI';
  prefix = '10777';
  billerCode = '10777';
  color = '#00529C';
  badgeBg = 'bg-blue-700';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: 'BRImo (BRI Mobile Banking)',
      steps: [
        'Buka aplikasi BRImo dan login dengan akun Anda.',
        "Pilih menu 'Tagihan' atau 'BRIVA'.",
        "Pilih 'Pembayaran Baru' dan masukkan Nomor BRIVA (10777 + NIM).",
        'Data pendaftar/mahasiswa dan nominal akan muncul otomatis.',
        "Klik 'Bayar' dan masukkan PIN BRImo.",
        'Bukti pembayaran elektronik otomatis tersimpan.',
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM BRI',
      steps: [
        'Masukkan kartu ATM BRI dan PIN.',
        "Pilih 'Transaksi Lain' > 'Pembayaran' > 'Lainnya' > 'BRIVA'.",
        'Masukkan Nomor BRIVA (10777 + NIM) lalu tekan Benar.',
        'Cek kesesuaian Nama Mahasiswa dan Total Tagihan.',
        "Tekan 'Ya' untuk menyelesaikan pembayaran.",
        'Simpan struk transaksi.',
      ],
    },
    {
      channel: 'IBANKING',
      title: 'Internet Banking BRI',
      steps: [
        'Login ke Internet Banking BRI.',
        "Pilih menu 'Pembayaran' > 'BRIVA'.",
        'Ketik Nomor Virtual Account BRIVA Anda.',
        'Konfirmasi pembayaran dengan Password dan m-Token.',
      ],
    },
    {
      channel: 'TELLER',
      title: 'Teller BRI',
      steps: [
        'Isi slip setoran BRIVA dengan kode perusahaan 10777 dan NIM Anda.',
        'Serahkan ke teller untuk proses verifikasi dan pembayaran.',
      ],
    },
  ];
}

/**
 * Bank Syariah Indonesia (BSI) Adapter
 * Prefix 900 + NIM
 */
export class BsiAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'BSI';
  name = 'Bank Syariah Indonesia (BSI)';
  shortName = 'BSI';
  prefix = '900';
  billerCode = '900';
  color = '#00A39D';
  badgeBg = 'bg-teal-600';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: 'BSI Mobile',
      steps: [
        'Buka aplikasi BSI Mobile dan lakukan login.',
        "Pilih menu 'Bayar' > 'Akademik'.",
        "Cari 'Universitas Gadjah Nusantara' atau masukkan kode institusi.",
        'Masukkan Nomor Virtual Account (900 + NIM).',
        'Cek detail mahasiswa dan jumlah UKT.',
        'Masukkan PIN BSI Mobile Anda dan simpan resi transfer.',
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM BSI',
      steps: [
        'Masukkan kartu ATM BSI dan PIN Anda.',
        "Pilih menu 'Pembayaran/Pembelian' > 'Akademik'.",
        'Masukkan kode institusi UGN dan Nomor Virtual Account Anda.',
        "Konfirmasi transaksi dan tekan 'Ya'.",
        'Ambil struk bukti pembayaran.',
      ],
    },
    {
      channel: 'IBANKING',
      title: 'BSI Net Banking',
      steps: [
        'Login ke BSI Net Banking.',
        "Pilih menu 'Pembayaran' > 'Institusi Pendidikan'.",
        'Masukkan Nomor VA BSI dan verifikasi dengan token.',
      ],
    },
    {
      channel: 'TELLER',
      title: 'Teller BSI',
      steps: [
        'Kunjungi kantor cabang BSI terdekat.',
        'Isi formulir setoran pembayaran pendidikan dengan Nomor VA BSI.',
        'Simpan slip validasi teller.',
      ],
    },
  ];
}

/**
 * Bank BTN Adapter
 * Prefix 99000 + NIM
 */
export class BtnAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'BTN';
  name = 'Bank Tabungan Negara (BTN)';
  shortName = 'BTN';
  prefix = '99000';
  billerCode = '99000';
  color = '#0D47A1';
  badgeBg = 'bg-blue-800';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: 'BTN Mobile',
      steps: [
        'Buka aplikasi BTN Mobile dan login.',
        "Pilih menu 'Pembayaran' > 'Pendidikan'.",
        "Pilih institusi UGN dan masukkan Nomor Virtual Account (99000 + NIM).",
        'Konfirmasi rincian tagihan dan selesaikan dengan PIN transaksi.',
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM BTN',
      steps: [
        'Masukkan kartu ATM dan PIN.',
        "Pilih 'Transaksi Lainnya' > 'Pembayaran' > 'Pendidikan'.",
        'Ketik Nomor Virtual Account BTN (99000 + NIM).',
        'Konfirmasi dan simpan resi pembayaran.',
      ],
    },
    {
      channel: 'IBANKING',
      title: 'BTN Internet Banking',
      steps: [
        'Login ke BTN Internet Banking.',
        "Pilih 'Pembayaran' > 'Pendidikan' > Masukkan nomor VA.",
      ],
    },
    {
      channel: 'TELLER',
      title: 'Teller BTN',
      steps: [
        'Lakukan pembayaran tagihan pendidikan di loket teller BTN terdekat.',
      ],
    },
  ];
}

/**
 * Bank BCA Adapter
 * Prefix 12345 + NIM
 */
export class BcaAdapter extends BaseBankAdapter {
  code: PaymentBankCode = 'BCA';
  name = 'Bank Central Asia (BCA)';
  shortName = 'BCA';
  prefix = '12345';
  billerCode = '12345';
  color = '#005BAA';
  badgeBg = 'bg-blue-600';
  instructions: BankInstruction[] = [
    {
      channel: 'MBANKING',
      title: 'BCA mobile / myBCA',
      steps: [
        'Buka BCA mobile dan pilih menu m-BCA.',
        "Pilih menu 'm-Transfer' > 'BCA Virtual Account'.",
        'Masukkan Nomor Virtual Account (12345 + NIM).',
        'Pastikan nama mahasiswa dan jumlah biaya kuliah sudah sesuai.',
        'Ketik PIN m-BCA Anda untuk memproses transaksi.',
        'Simpan bukti transfer pada riwayat m-BCA.',
      ],
    },
    {
      channel: 'ATM',
      title: 'ATM BCA',
      steps: [
        'Masukkan kartu ATM BCA dan 6 digit PIN Anda.',
        "Pilih menu 'Transaksi Lainnya' > 'Transfer' > 'Ke Rek BCA Virtual Account'.",
        'Masukkan Nomor Virtual Account (12345 + NIM) lalu tekan Benar.',
        'Konfirmasi nama dan nominal tagihan pada layar ATM.',
        "Tekan 'Ya' untuk menyelesaikan pembayaran dan simpan struk ATM.",
      ],
    },
    {
      channel: 'IBANKING',
      title: 'KlikBCA (Internet Banking)',
      steps: [
        'Login ke KlikBCA Individual.',
        "Pilih menu 'Transfer Dana' > 'Transfer ke BCA Virtual Account'.",
        'Masukkan nomor Virtual Account BCA dan otorisasi dengan KeyBCA.',
      ],
    },
    {
      channel: 'TELLER',
      title: 'Teller BCA',
      steps: [
        'Sampaikan ke Teller BCA ingin melakukan pembayaran ke BCA Virtual Account UGN.',
        'Sebutkan nomor VA (12345 + NIM) dan jumlah setoran.',
      ],
    },
  ];
}

// ─────────────────────────────────────────────────────────────
// Registry & Factory
// ─────────────────────────────────────────────────────────────

const bankAdapters: Map<PaymentBankCode, IBankAdapter> = new Map([
  ['MANDIRI', new MandiriAdapter()],
  ['BNI', new BniAdapter()],
  ['BRI', new BriAdapter()],
  ['BSI', new BsiAdapter()],
  ['BTN', new BtnAdapter()],
  ['BCA', new BcaAdapter()],
]);

export function getBankAdapter(code: PaymentBankCode | string): IBankAdapter {
  const normalized = (code || 'MANDIRI').toUpperCase() as PaymentBankCode;
  const adapter = bankAdapters.get(normalized);
  if (!adapter) {
    return bankAdapters.get('MANDIRI')!;
  }
  return adapter;
}

export function getAllBankAdapters(): IBankAdapter[] {
  return Array.from(bankAdapters.values());
}

export function findAdapterByVaNumber(vaNumber: string): { adapter: IBankAdapter; identifier: string } | null {
  const clean = String(vaNumber).replace(/\D/g, '');
  // Try longest prefix match first
  const sorted = getAllBankAdapters().sort((a, b) => b.prefix.length - a.prefix.length);
  for (const adapter of sorted) {
    if (clean.startsWith(adapter.prefix)) {
      const id = clean.slice(adapter.prefix.length);
      if (id.length > 0) {
        return { adapter, identifier: id };
      }
    }
  }
  return null;
}
