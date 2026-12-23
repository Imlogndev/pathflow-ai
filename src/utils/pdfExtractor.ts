/**
 * Client-side PDF text extractor (lazy-loaded pdfjs-dist so initial bundle stays lean).
 * - Enforces file size guard (<= 15MB) before buffering into memory.
 * - Supports page range selection (`startPage..endPage`) up to 25 pages / 18,000 chars.
 * - Explicitly detects scanned/image-only PDFs with no text layer (`PDF_NO_TEXT_LAYER`).
 */

export const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export type PdfExtractErrorCode =
  | 'PDF_TOO_LARGE'
  | 'PDF_NO_TEXT_LAYER'
  | 'PDF_CORRUPT';

export class PdfExtractError extends Error {
  code: PdfExtractErrorCode;
  constructor(code: PdfExtractErrorCode, message: string) {
    super(message);
    this.name = 'PdfExtractError';
    this.code = code;
  }
}

async function loadPdfDocument(file: File) {
  if (file.size > MAX_PDF_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new PdfExtractError(
      'PDF_TOO_LARGE',
      `File PDF nặng ${sizeMb}MB vượt quá giới hạn 15MB. Hãy tách bớt chương hoặc nén nhẹ file trước khi tải lên.`
    );
  }

  try {
    const pdfjs = await import('pdfjs-dist');
    const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: buffer });
    return await loadingTask.promise;
  } catch (err) {
    if (err instanceof PdfExtractError) throw err;
    throw new PdfExtractError(
      'PDF_CORRUPT',
      'Không mở được file PDF (file có thể bị hỏng hoặc đặt mật khẩu bảo vệ).'
    );
  }
}

/**
 * Inspects a PDF file (checks 15MB limit and returns total page count)
 * so the user can choose a specific chapter/page range before extracting text.
 */
export async function inspectPdfFile(
  file: File
): Promise<{ pageCount: number; sizeBytes: number }> {
  const pdf = await loadPdfDocument(file);
  return {
    pageCount: pdf.numPages,
    sizeBytes: file.size,
  };
}

export interface PdfExtractOptions {
  startPage?: number;
  endPage?: number;
  maxPages?: number;
}

export async function extractTextFromPdfFile(
  file: File,
  options: number | PdfExtractOptions = 25
): Promise<{
  text: string;
  pageCount: number;
  startPage: number;
  endPage: number;
  extractedPages: number;
}> {
  const opts: PdfExtractOptions =
    typeof options === 'number' ? { maxPages: options } : options;
  const maxPages = Math.max(1, Math.min(25, opts.maxPages ?? 25));

  const pdf = await loadPdfDocument(file);
  const totalPages = pdf.numPages;

  const startPage = Math.max(1, Math.min(totalPages, Math.floor(opts.startPage ?? 1)));
  const requestedEnd = Math.max(startPage, Math.min(totalPages, Math.floor(opts.endPage ?? totalPages)));
  const endPage = Math.min(requestedEnd, startPage + maxPages - 1);

  const chunks: string[] = [];
  let charCount = 0;

  for (let p = startPage; p <= endPage; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (pageText) {
      chunks.push(`[Trang ${p}] ${pageText}`);
      charCount += pageText.length;
    }
    if (charCount >= 18000) break;
  }

  const combined = chunks.join('\n\n').slice(0, 18000).trim();
  const textOnlyLength = combined.replace(/\[Trang\s*\d+\]/gi, '').trim().length;

  if (textOnlyLength < 25) {
    throw new PdfExtractError(
      'PDF_NO_TEXT_LAYER',
      `Không tìm thấy lớp chữ (text layer) từ trang ${startPage}–${endPage}. File PDF này có thể là ảnh scan — hãy chọn bản PDF có chữ gốc hoặc dán nội dung vào ô bên dưới.`
    );
  }

  return {
    text: combined,
    pageCount: totalPages,
    startPage,
    endPage,
    extractedPages: endPage - startPage + 1,
  };
}
