import { ActiveRecallCard, PracticeExerciseSet } from '../types';

function slugifyFileName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 48) || 'pathflow-study';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function triggerDownload(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export Flashcards as UTF-8 BOM CSV (directly importable into Anki & Quizlet).
 */
export function exportFlashcardsCsv(
  cards: ActiveRecallCard[],
  title: string
): void {
  const csvEscape = (s: string) => `"${s.replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;
  const rows = ['Front (Cau hoi),Back (Dap an),Hint (Goi y)'];
  for (const c of cards) {
    rows.push(
      [csvEscape(c.question), csvEscape(c.answer), csvEscape(c.hint ?? '')].join(',')
    );
  }
  // BOM ensures Vietnamese displays properly in Excel, Anki & Quizlet
  triggerDownload(
    '\uFEFF' + rows.join('\r\n'),
    'text/csv;charset=utf-8',
    `flashcards-${slugifyFileName(title)}.csv`
  );
}

/**
 * Export Flashcards as printable HTML (Save as PDF) or Microsoft Word (.doc).
 */
export function exportFlashcardsDocument(
  cards: ActiveRecallCard[],
  title: string,
  subtitle: string,
  format: 'html' | 'doc'
): void {
  const cardsHtml = cards
    .map(
      (c, i) => `
      <div class="card">
        <div class="q"><span class="badge">Thẻ ${i + 1}</span> ${escapeHtml(c.question)}</div>
        ${c.hint ? `<div class="hint">Gợi ý: ${escapeHtml(c.hint)}</div>` : ''}
        <div class="a"><strong>Đáp án:</strong> ${escapeHtml(c.answer)}</div>
      </div>`
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Flashcards — ${escapeHtml(title)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #18181b; max-width: 820px; margin: 28px auto; padding: 0 20px; line-height: 1.55; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #1e1b4b; }
  .sub { font-size: 13px; color: #52525b; margin-bottom: 20px; }
  .card { border: 1px solid #d4d4d8; border-radius: 10px; padding: 14px 16px; margin-bottom: 12px; page-break-inside: avoid; }
  .badge { display: inline-block; background: #4f46e5; color: #fff; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; margin-right: 6px; }
  .q { font-weight: 600; font-size: 14px; margin-bottom: 6px; }
  .hint { font-size: 12px; color: #71717a; font-style: italic; margin-bottom: 6px; }
  .a { font-size: 13px; background: #f4f4f5; padding: 10px 12px; border-radius: 8px; border-left: 3px solid #10b981; }
  .foot { margin-top: 24px; font-size: 11px; color: #71717a; text-align: center; border-top: 1px solid #e4e4e7; padding-top: 10px; }
  @media print { body { margin: 12px; } }
</style>
</head>
<body>
  <h1>Bộ Flashcard Lý thuyết: ${escapeHtml(title)}</h1>
  <div class="sub">${escapeHtml(subtitle)} · ${cards.length} thẻ Active Recall · Xuất từ PathFlow AI</div>
  ${cardsHtml}
  <div class="foot">PathFlow AI (pathflower.vercel.app) — Học chuẩn khoa học: Active Recall &amp; Spaced Repetition</div>
</body>
</html>`;

  if (format === 'doc') {
    triggerDownload(
      '\uFEFF' + html,
      'application/msword;charset=utf-8',
      `flashcards-${slugifyFileName(title)}.doc`
    );
  } else {
    triggerDownload(
      html,
      'text/html;charset=utf-8',
      `flashcards-${slugifyFileName(title)}.html`
    );
  }
}

/**
 * Build Practice Exercise Sheet separated into Section 1 (Questions) + Section 2 (Answer Key & Solutions)
 * so learners can self-test under time pressure (Testing Effect — Roediger & Karpicke, 2006).
 */
export function exportPracticeExerciseDocument(
  set: PracticeExerciseSet,
  subtitle: string,
  format: 'doc' | 'html' | 'md'
): void {
  const letters = ['A', 'B', 'C', 'D'];

  if (format === 'md') {
    const lines: string[] = [
      `# Đề Bài Tập Ôn Tập: ${set.title}`,
      `> ${subtitle} · Xuất từ PathFlow AI`,
      '',
      '## PHẦN 1: TRẮC NGHIỆM (Tự làm không nhìn đáp án)',
      '',
    ];
    set.mcqs.forEach((m, idx) => {
      lines.push(`**Câu ${idx + 1}.** ${m.question}`);
      m.options.forEach((opt, oi) => {
        lines.push(`- ${letters[oi] ?? oi + 1}. ${opt}`);
      });
      lines.push('');
    });
    if (set.written.length > 0) {
      lines.push('## PHẦN 2: TỰ LUẬN & THỰC HÀNH', '');
      set.written.forEach((w, idx) => {
        lines.push(`**Bài ${idx + 1} (${w.difficulty}):** ${w.prompt}`, '');
      });
    }
    lines.push('---', '', '## PHẦN 3: ĐÁP ÁN & GIẢI THÍCH CHI TIẾT', '');
    set.mcqs.forEach((m, idx) => {
      lines.push(
        `- **Câu ${idx + 1}: Đáp án ${letters[m.correctIndex] ?? 'A'}** — ${m.explanation}`
      );
    });
    if (set.written.length > 0) {
      lines.push('');
      set.written.forEach((w, idx) => {
        lines.push(`### Gợi ý lời giải Bài ${idx + 1}`, w.sampleSolution, '');
      });
    }
    triggerDownload(
      lines.join('\n'),
      'text/markdown;charset=utf-8',
      `bai-tap-${slugifyFileName(set.title)}.md`
    );
    return;
  }

  const mcqQuestionsHtml = set.mcqs
    .map(
      (m, i) => `
      <div class="qblock">
        <div class="qtitle">Câu ${i + 1}. ${escapeHtml(m.question)}</div>
        <ul class="opts">
          ${m.options
            .map((opt, oi) => `<li><strong>${letters[oi] ?? oi + 1}.</strong> ${escapeHtml(opt)}</li>`)
            .join('')}
        </ul>
      </div>`
    )
    .join('\n');

  const writtenQuestionsHtml = set.written
    .map(
      (w, i) => `
      <div class="qblock">
        <div class="qtitle">Bài ${i + 1} (${escapeHtml(w.difficulty)}): ${escapeHtml(w.prompt)}</div>
        <div class="blank-lines"></div>
      </div>`
    )
    .join('\n');

  const mcqAnswersHtml = set.mcqs
    .map(
      (m, i) => `
      <div class="ans">
        <strong>Câu ${i + 1}: Đáp án ${letters[m.correctIndex] ?? 'A'}</strong> — ${escapeHtml(
        m.explanation
      )}
      </div>`
    )
    .join('\n');

  const writtenAnswersHtml = set.written
    .map(
      (w, i) => `
      <div class="ans">
        <strong>Hướng dẫn giải Bài ${i + 1}:</strong><br/>
        ${escapeHtml(w.sampleSolution).replace(/\n/g, '<br/>')}
      </div>`
    )
    .join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Bài tập ôn tập — ${escapeHtml(set.title)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #18181b; max-width: 820px; margin: 28px auto; padding: 0 20px; line-height: 1.6; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #1e1b4b; }
  h2 { font-size: 16px; color: #312e81; border-bottom: 2px solid #e0e7ff; padding-bottom: 4px; margin-top: 24px; }
  .sub { font-size: 13px; color: #52525b; margin-bottom: 18px; }
  .qblock { margin-bottom: 14px; page-break-inside: avoid; }
  .qtitle { font-weight: 600; font-size: 14px; margin-bottom: 6px; }
  .opts { list-style: none; padding-left: 12px; margin: 0; font-size: 13.5px; }
  .opts li { margin-bottom: 3px; }
  .blank-lines { height: 64px; border: 1px dashed #d4d4d8; border-radius: 6px; margin-top: 6px; }
  .page-break { page-break-before: always; border-top: 2px dashed #a1a1aa; margin-top: 32px; padding-top: 16px; }
  .ans { font-size: 13px; background: #f0fdf4; border-left: 3px solid #10b981; padding: 9px 12px; border-radius: 6px; margin-bottom: 10px; }
  .foot { margin-top: 24px; font-size: 11px; color: #71717a; text-align: center; }
</style>
</head>
<body>
  <h1>Phiếu Bài Tập Ôn Tập: ${escapeHtml(set.title)}</h1>
  <div class="sub">${escapeHtml(subtitle)} · Tự làm bấm giờ theo chuẩn Testing Effect · PathFlow AI</div>

  <h2>PHẦN 1: CÂU HỎI TRẮC NGHIỆM (${set.mcqs.length} câu)</h2>
  ${mcqQuestionsHtml}

  ${
    set.written.length > 0
      ? `<h2>PHẦN 2: BÀI TẬP TỰ LUẬN / THỰC HÀNH (${set.written.length} bài)</h2>${writtenQuestionsHtml}`
      : ''
  }

  <div class="page-break">
    <h2>PHẦN 3: ĐÁP ÁN &amp; GIẢI THÍCH CHI TIẾT</h2>
    ${mcqAnswersHtml}
    ${writtenAnswersHtml}
  </div>

  <div class="foot">Xuất từ PathFlow AI (pathflower.vercel.app) — Dùng Ctrl+P để in hoặc lưu PDF</div>
</body>
</html>`;

  if (format === 'doc') {
    triggerDownload(
      '\uFEFF' + html,
      'application/msword;charset=utf-8',
      `bai-tap-${slugifyFileName(set.title)}.doc`
    );
  } else {
    triggerDownload(
      html,
      'text/html;charset=utf-8',
      `bai-tap-${slugifyFileName(set.title)}.html`
    );
  }
}
