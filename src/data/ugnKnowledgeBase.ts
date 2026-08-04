/**
 * Knowledge Base for Universitas Global Nusantara (UGN)
 * This file contains verified information about UGN campus
 * 
 * SCOPE: STRICTLY UGN ONLY - No other universities or campuses
 */

export interface KnowledgeItem {
  category: string;
  question: string;
  answer: string;
  keywords: string[];
  source?: string;
  lastUpdated: string;
}

/**
 * UGN Official Knowledge Base
 * All information must be verified and specific to Universitas Global Nusantara only
 */
export const UGN_KNOWLEDGE_BASE: KnowledgeItem[] = [
  // Campus Information
  {
    category: 'campus_info',
    question: 'Apa alamat kampus Universitas Global Nusantara (UGN)?',
    answer: 'Universitas Global Nusantara (UGN) berlokasi di [ALAMAT LENGKAP PERLU DIISI]. Silakan hubungi admin untuk informasi alamat yang akurat.',
    keywords: ['alamat', 'lokasi', 'kampus', 'dimana', 'address', 'location'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'campus_info',
    question: 'Apa website resmi Universitas Global Nusantara?',
    answer: 'Website resmi Universitas Global Nusantara (UGN) adalah [URL WEBSITE PERLU DIISI]. Anda dapat mengunjungi website tersebut untuk informasi lengkap tentang program studi, pendaftaran, dan berita kampus.',
    keywords: ['website', 'situs', 'url', 'online', 'web', 'resmi', 'official'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'campus_info',
    question: 'Bagaimana cara menghubungi Universitas Global Nusantara?',
    answer: 'Anda dapat menghubungi UGN melalui:\n- Telepon: [NOMOR TELEPON PERLU DIISI]\n- Email: [EMAIL RESMI PERLU DIISI]\n- WhatsApp: [NOMOR WA PERLU DIISI]\n- Atau kunjungi langsung kampus kami.',
    keywords: ['kontak', 'hubungi', 'telepon', 'email', 'whatsapp', 'contact'],
    lastUpdated: '2025-01-31',
  },
  
  // Academic Programs
  {
    category: 'academic',
    question: 'Apa saja fakultas yang tersedia di UGN?',
    answer: 'Informasi tentang fakultas dan program studi yang tersedia di UGN dapat Anda temukan di sistem akademik atau hubungi bagian akademik untuk informasi terkini.',
    keywords: ['fakultas', 'jurusan', 'program studi', 'prodi', 'faculty', 'major'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'academic',
    question: 'Bagaimana sistem perkuliahan di UGN?',
    answer: 'UGN menerapkan sistem perkuliahan yang modern dengan kombinasi pembelajaran tatap muka dan online melalui platform SIA (Sistem Informasi Akademik). Mahasiswa dapat mengakses materi kuliah, tugas, dan jadwal melalui sistem ini.',
    keywords: ['perkuliahan', 'sistem', 'pembelajaran', 'kuliah', 'class', 'learning'],
    lastUpdated: '2025-01-31',
  },
  
  // Admission & Registration
  {
    category: 'admission',
    question: 'Bagaimana cara mendaftar di UGN?',
    answer: 'Pendaftaran mahasiswa baru UGN dapat dilakukan secara online melalui sistem pendaftaran di website resmi UGN. Proses pendaftaran meliputi pengisian formulir, upload dokumen, dan pembayaran biaya pendaftaran.',
    keywords: ['pendaftaran', 'daftar', 'masuk', 'admission', 'registration', 'enroll'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'admission',
    question: 'Apa persyaratan untuk mendaftar di UGN?',
    answer: 'Persyaratan umum pendaftaran di UGN meliputi:\n- Ijazah SMA/SMK/sederajat\n- Transkrip nilai\n- Kartu identitas (KTP/KK)\n- Pas foto terbaru\n- Dokumen pendukung lainnya sesuai program studi yang dipilih',
    keywords: ['persyaratan', 'syarat', 'dokumen', 'requirements', 'documents'],
    lastUpdated: '2025-01-31',
  },
  
  // Facilities & Services
  {
    category: 'facilities',
    question: 'Fasilitas apa saja yang tersedia di kampus UGN?',
    answer: 'Kampus UGN dilengkapi dengan berbagai fasilitas untuk mendukung kegiatan akademik dan kemahasiswaan, termasuk ruang kuliah, laboratorium, perpustakaan, dan fasilitas olahraga. Untuk informasi detail, silakan kunjungi kampus atau hubungi bagian informasi.',
    keywords: ['fasilitas', 'facilities', 'perpustakaan', 'library', 'lab', 'laboratorium'],
    lastUpdated: '2025-01-31',
  },
  
  // About UGN
  {
    category: 'about',
    question: 'Apa visi dan misi Universitas Global Nusantara?',
    answer: 'Universitas Global Nusantara (UGN) memiliki visi untuk menjadi universitas yang unggul dalam menghasilkan lulusan berkualitas dan berkontribusi pada pembangunan bangsa. Untuk informasi lengkap tentang visi, misi, dan nilai-nilai UGN, silakan kunjungi website resmi atau hubungi bagian informasi.',
    keywords: ['visi', 'misi', 'tentang', 'about', 'profil', 'profile', 'sejarah', 'history'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'about',
    question: 'Apa keunggulan kuliah di UGN?',
    answer: 'UGN menawarkan berbagai keunggulan termasuk:\n- Sistem pembelajaran modern dengan teknologi terkini\n- Dosen berkualitas dan berpengalaman\n- Fasilitas kampus yang lengkap\n- Program magang dan kerja sama dengan industri\n- Biaya pendidikan yang terjangkau',
    keywords: ['keunggulan', 'kelebihan', 'mengapa', 'why', 'advantage', 'benefit'],
    lastUpdated: '2025-01-31',
  },
  
  // Student Services
  {
    category: 'services',
    question: 'Bagaimana cara mengakses SIA (Sistem Informasi Akademik) UGN?',
    answer: 'Mahasiswa dapat mengakses SIA UGN melalui website atau aplikasi dengan menggunakan username dan password yang diberikan saat registrasi. Melalui SIA, mahasiswa dapat melihat jadwal kuliah, mengumpulkan tugas, melihat nilai, dan mengakses berbagai layanan akademik lainnya.',
    keywords: ['sia', 'sistem informasi', 'akses', 'login', 'portal', 'mahasiswa'],
    lastUpdated: '2025-01-31',
  },
  {
    category: 'services',
    question: 'Siapa yang bisa saya hubungi jika ada masalah akademik?',
    answer: 'Untuk masalah akademik, Anda dapat menghubungi:\n- Dosen wali/pembimbing akademik Anda\n- Bagian akademik fakultas\n- Bantuan melalui chatbot SIA ini untuk pertanyaan umum\nUntuk masalah spesifik, silakan kunjungi bagian akademik di kampus.',
    keywords: ['bantuan', 'masalah', 'help', 'support', 'problem', 'issue'],
    lastUpdated: '2025-01-31',
  },
];

/**
 * Search knowledge base for relevant information
 * Returns matching knowledge items based on query
 */
export function searchKnowledgeBase(query: string): KnowledgeItem[] {
  const lowercaseQuery = query.toLowerCase();
  const tokens = lowercaseQuery.split(/\s+/);
  
  // Score each knowledge item based on keyword matches
  const scoredItems = UGN_KNOWLEDGE_BASE.map(item => {
    let score = 0;
    
    // Check if any token matches keywords
    for (const token of tokens) {
      for (const keyword of item.keywords) {
        if (keyword.includes(token) || token.includes(keyword)) {
          score += 2;
        }
      }
      
      // Check question text
      if (item.question.toLowerCase().includes(token)) {
        score += 1;
      }
      
      // Check answer text
      if (item.answer.toLowerCase().includes(token)) {
        score += 0.5;
      }
    }
    
    return { item, score };
  });
  
  // Return items with score > 0, sorted by score descending
  return scoredItems
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}

/**
 * Get all knowledge items by category
 */
export function getKnowledgeByCategory(category: string): KnowledgeItem[] {
  return UGN_KNOWLEDGE_BASE.filter(item => item.category === category);
}

/**
 * Get all available categories
 */
export function getKnowledgeCategories(): string[] {
  return [...new Set(UGN_KNOWLEDGE_BASE.map(item => item.category))];
}
