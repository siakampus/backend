/**
 * Knowledge Base Service
 * Provides access to UGN (Universitas Global Nusantara) knowledge base
 * and ensures responses are strictly scoped to UGN only
 */

import { searchKnowledgeBase, getKnowledgeByCategory, getKnowledgeCategories, KnowledgeItem } from '../data/ugnKnowledgeBase.js';

export class KnowledgeBaseService {
  /**
   * Search for relevant knowledge based on user query
   * Returns top matching results with UGN-specific information
   */
  searchKnowledge(query: string, maxResults: number = 3): KnowledgeItem[] {
    const results = searchKnowledgeBase(query);
    return results.slice(0, maxResults);
  }

  /**
   * Get knowledge items by category
   */
  getByCategory(category: string): KnowledgeItem[] {
    return getKnowledgeByCategory(category);
  }

  /**
   * Get all available categories
   */
  getCategories(): string[] {
    return getKnowledgeCategories();
  }

  /**
   * Format knowledge items for chatbot context
   * Creates a structured text that can be injected into the system prompt
   */
  formatKnowledgeForContext(items: KnowledgeItem[]): string {
    if (items.length === 0) {
      return '';
    }

    const formatted = items.map((item, index) => {
      return `${index + 1}. ${item.question}\n   ${item.answer}`;
    }).join('\n\n');

    return `Informasi Relevan dari Knowledge Base UGN:\n${formatted}`;
  }

  /**
   * Check if query is asking about general campus information
   * Returns true if the query is about UGN general info (address, website, contact, etc.)
   */
  isGeneralInfoQuery(query: string): boolean {
    const generalInfoKeywords = [
      'alamat', 'lokasi', 'kampus', 'dimana', 'address', 'location',
      'website', 'situs', 'url', 'web',
      'kontak', 'hubungi', 'telepon', 'email', 'whatsapp', 'contact',
      'fakultas', 'jurusan', 'program studi', 'prodi',
      'daftar', 'pendaftaran', 'masuk', 'admission', 'registration',
      'fasilitas', 'perpustakaan', 'library', 'lab',
      'visi', 'misi', 'tentang', 'about', 'profil',
      'ugn', 'universitas global nusantara'
    ];

    const lowercaseQuery = query.toLowerCase();
    return generalInfoKeywords.some(keyword => lowercaseQuery.includes(keyword));
  }

  /**
   * Get UGN scope enforcement text for system prompt
   * This ensures the chatbot only discusses UGN, not other universities
   */
  getUGNScopeEnforcement(): string {
    return `
PENTING - BATASAN SCOPE:
Anda HANYA boleh memberikan informasi tentang Universitas Global Nusantara (UGN).
JANGAN memberikan informasi tentang universitas, kampus, atau institusi pendidikan lain.
Jika pengguna menanyakan tentang universitas lain, dengan sopan arahkan mereka kembali ke informasi UGN atau katakan bahwa Anda hanya dapat membantu dengan informasi terkait UGN.

Contoh respons jika ditanya tentang universitas lain:
"Maaf, saya hanya dapat membantu dengan informasi terkait Universitas Global Nusantara (UGN). Untuk informasi tentang institusi lain, silakan hubungi institusi tersebut secara langsung."
`;
  }

  /**
   * Validate that response is scoped to UGN only
   * This is a basic check to prevent leaking information about other universities
   */
  validateUGNScope(response: string): boolean {
    // List of other major Indonesian universities that should NOT be mentioned
    const otherUniversities = [
      'universitas indonesia', 'ui ', ' ui,', ' ui.',
      'itb', 'institut teknologi bandung',
      'ugm', 'universitas gadjah mada',
      'its', 'institut teknologi sepuluh',
      'unpad', 'universitas padjadjaran',
      'undip', 'universitas diponegoro',
      'unair', 'universitas airlangga',
      'ipb', 'institut pertanian bogor',
      'upi', 'universitas pendidikan indonesia',
      'telkom university', 'universitas telkom',
      'binus', 'bina nusantara',
      'trisakti', 'universitas trisakti',
      'petra', 'universitas kristen petra',
      'atmajaya', 'universitas atma jaya'
    ];

    const lowerResponse = response.toLowerCase();
    
    // Check if response mentions other universities
    for (const university of otherUniversities) {
      if (lowerResponse.includes(university)) {
        // Found mention of another university - scope violation
        return false;
      }
    }

    return true;
  }
}

export default new KnowledgeBaseService();
