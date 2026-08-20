/**
 * Standalone test: parse the PDF and call Ollama gemma3:1b to summarize it.
 * Usage: node test-summarizer.mjs [host]
 *   host defaults to 172.18.0.1
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { readFileSync, existsSync } from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Config ────────────────────────────────────────────────────────────────────
const HOST    = process.argv[2] || '172.18.0.1';
const PORT    = 11434;
const MODEL   = 'gemma3:1b';
const PDF_REL = 'uploads/courses/Materials/Layered_architecture_revisited__Comparison_of_research_and_practice-1784909712116-772749812.pdf';
const PDF_ABS = path.resolve(__dirname, PDF_REL);

// ── 1. Check Ollama connectivity ──────────────────────────────────────────────
console.log(`\n[1] Checking Ollama at http://${HOST}:${PORT}/api/tags ...`);
let tagsRes;
try {
  tagsRes = await fetch(`http://${HOST}:${PORT}/api/tags`, {
    signal: AbortSignal.timeout(5000),
  });
} catch (e) {
  console.error(`    FAILED to reach Ollama: ${e.message}`);
  console.error(`    Make sure Windows Firewall allows port ${PORT} from 172.18.0.0/16`);
  process.exit(1);
}
const tags = await tagsRes.json();
const models = tags.models?.map(m => m.name) ?? [];
console.log(`    Available models: ${models.join(', ') || '(none)'}`);
if (!models.some(m => m.startsWith('gemma3:1b'))) {
  console.warn(`    WARNING: gemma3:1b not found — run: ollama pull gemma3:1b`);
}

// ── 2. Parse PDF ───────────────────────────────────────────────────────────────
console.log(`\n[2] Parsing PDF: ${PDF_REL}`);
if (!existsSync(PDF_ABS)) {
  console.error(`    File not found: ${PDF_ABS}`);
  process.exit(1);
}

// Dynamically import the project's documentParser
const { default: documentParser } = await import('./dist/utils/documentParser.js');
const parsed = await documentParser.parseDocument(PDF_ABS);
const truncated = documentParser.truncateText(parsed.text, 15000);

console.log(`    File type : ${parsed.fileType}`);
console.log(`    Pages     : ${parsed.pageCount}`);
console.log(`    Text len  : ${parsed.text.length} chars (truncated to ${truncated.length})`);

// ── 3. Call LLM ────────────────────────────────────────────────────────────────
console.log(`\n[3] Calling gemma3:1b for summarization (bahasa Indonesia) ...`);

const systemInstruction = `Anda adalah mesin pembuat ringkasan akademik profesional.

ATURAN FORMAT MUTLAK (HARUS DIPATUHI):
1. HASILKAN HANYA PARAGRAF TEKS BIASA (Plain text).
2. DILARANG KERAS menggunakan cetak tebal (**teks**), cetak miring (*teks*), atau simbol pemformatan markdown apa pun.
3. DILARANG KERAS menggunakan daftar berbutir (bullet points), strip (-), atau daftar bernomor. Susun seluruh informasi menjadi paragraf naratif yang mengalir.
4. DILARANG menyertakan kalimat sapaan, kata pengantar, atau judul.
5. DILARANG menyertakan kalimat penutup atau pertanyaan.
6. Selalu gunakan Bahasa Indonesia yang baku dan formal.`;

const userPrompt = `Informasi Dokumen:
Judul: "Layered Architecture Revisited: Comparison of Research and Practice"
Mata Kuliah: "Arsitektur Perangkat Lunak"

Teks yang harus diringkas:
${truncated}

TULISKAN RINGKASAN DI BAWAH INI (Tanpa judul, tanpa sapaan, tanpa markdown, langsung kata pertama dari kalimat pertama materi):
`;

const messages = [
  { role: 'system', content: systemInstruction },
  { role: 'user',   content: userPrompt },
];

const t0 = Date.now();
let llmRes;
try {
  llmRes = await fetch(`http://${HOST}:${PORT}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, messages, stream: false }),
    signal: AbortSignal.timeout(120_000),
  });
} catch (e) {
  console.error(`    LLM call failed: ${e.message}`);
  process.exit(1);
}

if (!llmRes.ok) {
  console.error(`    Ollama error: ${llmRes.status} ${llmRes.statusText}`);
  process.exit(1);
}

const llmData = await llmRes.json();
const summary = llmData?.message?.content ?? '';
const elapsed = ((Date.now() - t0) / 1000).toFixed(1);

console.log(`    Done in ${elapsed}s\n`);
console.log('═'.repeat(70));
console.log('RINGKASAN (gemma3:1b):');
console.log('═'.repeat(70));
console.log(summary);
console.log('═'.repeat(70));
