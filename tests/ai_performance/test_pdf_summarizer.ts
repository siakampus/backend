/**
 * Test script: PDF Parser + AI Summarizer
 *
 * Tests the fixed DocumentParser against actual PDF files in uploads/,
 * then invokes the ChatbotService summarizer logic standalone (without
 * needing a running DB or server).
 *
 * Usage: npx tsx test_pdf_summarizer.ts
 */

import fs from 'fs/promises';
import path from 'path';
import { PDFParse } from 'pdf-parse';

// ── 1. Direct pdf-parse v2 test ──────────────────────────────────────

async function testPdfParseV2(filePath: string) {
  console.log(`\n${'═'.repeat(70)}`);
  console.log(`📄 Testing pdf-parse v2 on: ${path.basename(filePath)}`);
  console.log('═'.repeat(70));

  const buf = await fs.readFile(filePath);
  const parser = new PDFParse({ data: buf });

  try {
    const text = await parser.getText();
    const info = await parser.getInfo();

    console.log(`  ✅ Pages: ${text.total}`);
    console.log(`  ✅ Text length: ${text.text.length} chars`);
    console.log(`  ✅ Title (metadata): ${(info.info as any)?.Title || '(none)'}`);
    console.log(`  ✅ First 300 chars:\n${'─'.repeat(50)}`);
    console.log(`  ${text.text.substring(0, 300).replace(/\n/g, '\n  ')}`);
    console.log('─'.repeat(50));

    return { success: true, text: text.text, pages: text.total };
  } finally {
    await parser.destroy();
  }
}

// ── 2. DocumentParser integration test ───────────────────────────────

async function testDocumentParser(filePath: string) {
  // Dynamic import so this works whether or not the project was already compiled
  const { DocumentParser } = await import('../../src/utils/documentParser.js');
  const dp = new DocumentParser();

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`🔧 Testing DocumentParser on: ${path.basename(filePath)}`);
  console.log('═'.repeat(70));

  const result = await dp.parseDocument(filePath);
  console.log(`  ✅ File type: ${result.fileType}`);
  console.log(`  ✅ Pages: ${result.pageCount ?? 'N/A'}`);
  console.log(`  ✅ Extracted text length: ${result.text.length} chars`);

  const truncated = dp.truncateText(result.text, 500);
  console.log(`  ✅ Truncated preview:\n${'─'.repeat(50)}`);
  console.log(`  ${truncated.replace(/\n/g, '\n  ')}`);
  console.log('─'.repeat(50));

  return result;
}

// ── 3. Simulated AI Summarization ────────────────────────────────────

async function testSummarizer(filePath: string, parsedText: string, pageCount: number | undefined) {
  const provider = process.env.CHATBOT_PROVIDER || 'ollama';
  const apiUrl = process.env.CHATBOT_API_URL || 'http://localhost:11434';
  const model = process.env.CHATBOT_MODEL || 'gemma3:1b';
  const apiKey = process.env.CHATBOT_API_KEY || '';
  const title = path.basename(filePath, path.extname(filePath));

  console.log(`\n${'═'.repeat(70)}`);
  console.log(`🤖 Testing AI Summarizer on: ${path.basename(filePath)}`);
  console.log(`   Provider: ${provider} | Model: ${model}`);
  console.log('═'.repeat(70));

  // Truncate for LLM
  const maxChars = 15000;
  let textForLLM = parsedText;
  if (textForLLM.length > maxChars) {
    textForLLM = textForLLM.slice(0, maxChars) + '\n\n[... Content truncated due to length ...]';
  }

  const systemInstruction = `You are an academic assistant that summarizes course materials.
Your task is to read the provided document and create a clear, structured summary.

Follow these rules:
- Extract the main topics and key concepts
- Organize the summary with clear sections
- Highlight important definitions, formulas, or procedures
- Keep the summary concise but comprehensive
- Use bullet points for clarity
- Write in Indonesian (Bahasa Indonesia) if the document is in Indonesian, otherwise use English

Document Title: "${title}"
${pageCount ? `Pages: ${pageCount}` : ''}

---

Please provide a structured summary of the document below.`;

  const userPrompt = `Here is the document content:\n\n${textForLLM}`;

  try {
    let summary = '';

    if (provider === 'ollama') {
      const url = apiUrl.endsWith('/api/chat') ? apiUrl : `${apiUrl.replace(/\/$/, '')}/api/chat`;

      console.log(`  📡 Calling Ollama at: ${url}`);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
          stream: false,
        }),
        signal: AbortSignal.timeout(120_000),
      });

      if (!response.ok) {
        throw new Error(`Ollama error: ${response.status} ${response.statusText}`);
      }

      const data: any = await response.json();
      summary = data?.message?.content || '';
    } else if (provider === 'gemini') {
      if (!apiKey || apiKey === 'test_api_key') {
        throw new Error('Gemini API key is not configured');
      }

      const geminiModel = model.includes('gemini') ? model : 'gemini-1.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`;

      console.log(`  📡 Calling Gemini API...`);

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemInstruction }] },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini error: ${response.status} ${response.statusText}`);
      }

      const data: any = await response.json();
      summary = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      throw new Error(`Unsupported provider: ${provider}`);
    }

    if (summary) {
      console.log(`  ✅ Summary generated (${summary.length} chars):`);
      console.log('─'.repeat(50));
      console.log(summary);
      console.log('─'.repeat(50));
    } else {
      console.log('  ⚠️  LLM returned empty summary');
    }

    return { success: true, summary };
  } catch (error: any) {
    console.log(`  ⚠️  LLM call failed: ${error.message}`);
    console.log(`  📋 Fallback: showing first 3 paragraphs instead...`);

    const paragraphs = parsedText.split('\n\n').filter(p => p.trim().length > 50);
    const preview = paragraphs.slice(0, 3).join('\n\n');
    console.log('─'.repeat(50));
    console.log(preview.substring(0, 800));
    console.log('─'.repeat(50));

    return { success: false, error: error.message };
  }
}

// ── Main ─────────────────────────────────────────────────────────────

async function main() {
  // Load env
  const { default: dotenv } = await import('dotenv');
  dotenv.config();

  console.log('🔬 PDF Parser & AI Summarizer Test Suite');
  console.log('=========================================\n');

  // Find all PDFs in uploads/courses/Materials
  const materialsDir = path.resolve(process.cwd(), 'uploads/courses/Materials');
  const files = await fs.readdir(materialsDir);
  const pdfFiles = files.filter(f => f.endsWith('.pdf'));

  console.log(`Found ${pdfFiles.length} PDF files in uploads/courses/Materials:`);
  pdfFiles.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));

  // Also check root uploads
  const rootUploadsDir = path.resolve(process.cwd(), 'uploads');
  const rootFiles = await fs.readdir(rootUploadsDir);
  const rootPdfs = rootFiles.filter(f => f.endsWith('.pdf'));
  if (rootPdfs.length > 0) {
    console.log(`\nFound ${rootPdfs.length} additional PDFs in uploads/:`);
    rootPdfs.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
  }

  // Test the first 2 PDFs from Materials
  const testFiles = pdfFiles.slice(0, 2).map(f => path.join(materialsDir, f));

  const results: any[] = [];

  for (const filePath of testFiles) {
    try {
      // Test 1: Direct pdf-parse v2
      const pdfResult = await testPdfParseV2(filePath);

      // Test 2: DocumentParser integration
      const dpResult = await testDocumentParser(filePath);

      // Test 3: AI Summarizer
      const summaryResult = await testSummarizer(filePath, dpResult.text, dpResult.pageCount);

      results.push({
        file: path.basename(filePath),
        pdfParse: '✅',
        documentParser: '✅',
        summarizer: summaryResult.success ? '✅ (LLM)' : '⚠️ (fallback)',
      });
    } catch (error: any) {
      console.error(`\n❌ Error processing ${path.basename(filePath)}: ${error.message}`);
      results.push({
        file: path.basename(filePath),
        error: error.message,
      });
    }
  }

  // Summary table
  console.log(`\n\n${'═'.repeat(70)}`);
  console.log('📊 TEST RESULTS SUMMARY');
  console.log('═'.repeat(70));
  console.table(results);
}

main().catch(e => {
  console.error('Fatal error:', e);
  process.exit(1);
});
