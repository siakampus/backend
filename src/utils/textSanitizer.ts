/**
 * Membersihkan semua pemformatan Markdown dari teks string.
 * @param text Teks mentah dari respons LLM
 * @returns Teks polos (plain text) tanpa format markdown
 */
export function sanitizeMarkdown(text: string): string {
    if (!text) return '';

    return text
        // 1. Hapus Blok Kode (```code```) dan inline code (`code`)
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`([^`]+)`/g, '$1')

        // 2. Hapus SEMUA simbol pagar (#) di mana pun posisinya (awal, tengah, akhir)
        .replace(/#+/g, '')

        // 3. Hapus Bold (**teks** atau __teks__) & Italic (*teks* atau _teks_)
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')

        // 4. Hapus Strikethrough (~~teks~~)
        .replace(/~~(.*?)~~/g, '$1')

        // 5. Hapus Bullet Points (- , * , + , •, ·, ‣, ▪, ●, ○) di awal baris
        .replace(/^[\s]*[-*+•·‣▪●○◦]\s+/gm, '')

        // 6. Hapus Daftar Angka (1. , 2. ) di awal baris
        .replace(/^[\s]*\d+\.\s+/gm, '')

        // 7. Hapus Blockquotes (> teks)
        .replace(/^>\s+/gm, '')

        // 8. Hapus Garis Horizontal (---, ***, ___)
        .replace(/^[-*_]{3,}\s*$/gm, '')

        // 9. Hapus Link ([teks](url) -> diambil teksnya saja)
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

        // 10. Rapikan baris kosong dan spasi berlebihan
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
}