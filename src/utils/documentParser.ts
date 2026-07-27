import fs from 'fs/promises';
import path from 'path';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Decode the handful of XML entities that appear in Office Open XML text runs.
 */
function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(parseInt(code, 10)));
}

export interface ParsedDocument {
  text: string;
  pageCount?: number;
  fileType: string;
}

/**
 * Parse various document formats and extract text content.
 * Supports: PDF, TXT, and basic text files.
 */
export class DocumentParser {
  /**
   * Parse a document file and return extracted text.
   * @param filePath - Absolute path to the document file
   * @returns ParsedDocument with extracted text
   */
  async parseDocument(filePath: string): Promise<ParsedDocument> {
    const ext = path.extname(filePath).toLowerCase();

    try {
      await fs.access(filePath);
    } catch (error) {
      throw new AppError(`File not found: ${filePath}`, 404);
    }

    switch (ext) {
      case '.pdf':
        return await this.parsePDF(filePath);
      case '.docx':
        return await this.parseDocx(filePath);
      case '.pptx':
        return await this.parsePptx(filePath);
      case '.txt':
      case '.md':
      case '.markdown':
        return await this.parseText(filePath);
      default:
        throw new AppError(
          `Unsupported file type: ${ext}. Supported types: .pdf, .docx, .pptx, .txt, .md`,
          400
        );
    }
  }

  /**
   * Parse PDF file using pdf-parse v2 library.
   */
  private async parsePDF(filePath: string): Promise<ParsedDocument> {
    let parser: PDFParse | undefined;
    try {
      const dataBuffer = await fs.readFile(filePath);
      parser = new PDFParse({ data: dataBuffer });

      const textResult = await parser.getText();

      if (!textResult.text || textResult.text.trim().length === 0) {
        throw new AppError('PDF contains no extractable text (might be scanned images)', 400);
      }

      return {
        text: textResult.text.trim(),
        pageCount: textResult.total,
        fileType: 'pdf',
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError(`Failed to parse PDF: ${error.message}`, 500);
    } finally {
      if (parser) {
        await parser.destroy();
      }
    }
  }

  /**
   * Parse a Word .docx file using mammoth (extracts raw text).
   */
  private async parseDocx(filePath: string): Promise<ParsedDocument> {
    try {
      const result = await mammoth.extractRawText({ path: filePath });

      if (!result.value || result.value.trim().length === 0) {
        throw new AppError('DOCX contains no extractable text', 400);
      }

      return {
        text: result.value.trim(),
        fileType: 'docx',
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError(`Failed to parse DOCX: ${error.message}`, 500);
    }
  }

  /**
   * Parse a PowerPoint .pptx file.
   *
   * A .pptx is a ZIP archive; each slide lives at ppt/slides/slideN.xml and the
   * visible text sits inside <a:t>...</a:t> runs. We unzip in-memory with JSZip,
   * concatenate the slide XML in slide order, and strip everything but the text
   * runs. No native/office dependency required.
   */
  private async parsePptx(filePath: string): Promise<ParsedDocument> {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const zip = await JSZip.loadAsync(dataBuffer);

      // Collect slide XML files and sort them by their numeric index so the
      // extracted text follows the real slide order (slide1, slide2, ... slide10).
      const slidePaths = Object.keys(zip.files)
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
        .sort((a, b) => {
          const na = parseInt(a.match(/slide(\d+)\.xml$/)?.[1] ?? '0', 10);
          const nb = parseInt(b.match(/slide(\d+)\.xml$/)?.[1] ?? '0', 10);
          return na - nb;
        });

      if (slidePaths.length === 0) {
        throw new AppError('PPTX contains no slides', 400);
      }

      const slideTexts: string[] = [];
      for (let i = 0; i < slidePaths.length; i++) {
        const xml = await zip.files[slidePaths[i]].async('string');

        // Pull out every <a:t>...</a:t> text run. The `s` flag lets runs span
        // newlines; entities are decoded afterwards.
        const runs = [...xml.matchAll(/<a:t>(.*?)<\/a:t>/gs)].map((m) =>
          decodeXmlEntities(m[1]),
        );

        const slideText = runs.join(' ').replace(/\s+/g, ' ').trim();
        if (slideText.length > 0) {
          slideTexts.push(`--- Slide ${i + 1} ---\n${slideText}`);
        }
      }

      const text = slideTexts.join('\n\n').trim();

      if (text.length === 0) {
        throw new AppError(
          'PPTX contains no extractable text (might be image-only slides)',
          400,
        );
      }

      return {
        text,
        pageCount: slidePaths.length,
        fileType: 'pptx',
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError(`Failed to parse PPTX: ${error.message}`, 500);
    }
  }

  /**
   * Parse plain text files.
   */
  private async parseText(filePath: string): Promise<ParsedDocument> {
    try {
      const text = await fs.readFile(filePath, 'utf-8');

      if (!text || text.trim().length === 0) {
        throw new AppError('Text file is empty', 400);
      }

      return {
        text: text.trim(),
        fileType: 'text',
      };
    } catch (error: any) {
      if (error instanceof AppError) throw error;
      throw new AppError(`Failed to read text file: ${error.message}`, 500);
    }
  }

  /**
   * Truncate text to a maximum length (for LLM token limits).
   * @param text - Original text
   * @param maxChars - Maximum characters (default: 15000 ≈ 4000 tokens)
   */
  truncateText(text: string, maxChars: number = 15000): string {
    if (text.length <= maxChars) return text;

    const truncated = text.slice(0, maxChars);
    return truncated + '\n\n[... Content truncated due to length ...]';
  }
}

const documentParser = new DocumentParser();
export default documentParser;
