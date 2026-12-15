/**
 * Client-side PDF text extractor (lazy-loaded pdfjs-dist so initial bundle stays lean).
 * Extracts up to 25 pages / 18,000 characters cleanly in the browser for AI Flashcards & Exercises.
 */
export async function extractTextFromPdfFile(
  file: File,
  maxPages = 25
): Promise<{ text: string; pageCount: number }> {
  const pdfjs = await import('pdfjs-dist');
  // Point worker to Vite-resolved worker URL from pdfjs-dist package
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const limit = Math.min(totalPages, maxPages);
  const chunks: string[] = [];
  let charCount = 0;

  for (let p = 1; p <= limit; p++) {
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

  return {
    text: chunks.join('\n\n').slice(0, 18000),
    pageCount: totalPages,
  };
}
