import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Download,
  RotateCcw,
} from 'lucide-react';
import { StudyPack } from '../types';
import { PathFlowLogo } from './PathFlowLogo';

interface SharedStudyPackViewProps {
  pack: StudyPack | null;
  sharedBy?: string;
  shareKey: string;
  isLegacyBase64?: boolean;
  loading?: boolean;
  notFound?: boolean;
  onSaveToWorkspace?: (pack: StudyPack) => void;
  onExit: () => void;
}

type RecipientTab = 'flashcards' | 'quiz' | 'summary';

function loadLocalKnownCards(shareKey: string): string[] {
  try {
    const raw = localStorage.getItem(`pathflow_shared_known_v1_${shareKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveLocalKnownCards(shareKey: string, ids: string[]): void {
  try {
    localStorage.setItem(`pathflow_shared_known_v1_${shareKey}`, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export const SharedStudyPackView: React.FC<SharedStudyPackViewProps> = ({
  pack,
  sharedBy = 'Bạn cùng lớp',
  shareKey,
  isLegacyBase64 = false,
  loading = false,
  notFound = false,
  onSaveToWorkspace,
  onExit,
}) => {
  const [tab, setTab] = useState<RecipientTab>('flashcards');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>(() => loadLocalKnownCards(shareKey));
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const cards = pack?.flashcards ?? [];
  const safeIdx = cards.length > 0 ? Math.min(cardIdx, cards.length - 1) : 0;
  const currentCard = cards[safeIdx];
  const knownSet = useMemo(() => new Set(knownIds), [knownIds]);

  const toggleKnown = (cardId: string, markKnown: boolean) => {
    const next = markKnown
      ? Array.from(new Set([...knownIds, cardId]))
      : knownIds.filter((id) => id !== cardId);
    setKnownIds(next);
    saveLocalKnownCards(shareKey, next);
    setFlipped(false);
    if (safeIdx + 1 < cards.length) {
      setCardIdx(safeIdx + 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <PathFlowLogo size={40} className="mx-auto rounded-xl" />
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
            Đang mở bộ ôn thi được chia sẻ...
          </p>
        </div>
      </div>
    );
  }

  if (notFound || !pack) {
    return (
      <div
        data-testid="shared-pack-not-found"
        className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
              Link chia sẻ không tồn tại hoặc đã bị thu hồi
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Chủ bộ ôn thi có thể đã tắt link chia sẻ hoặc xóa bộ ôn này. Bạn vẫn có thể tạo bộ ôn riêng miễn phí trên PathFlow AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="w-full py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            Mở PathFlow AI
          </button>
        </div>
      </div>
    );
  }

  const quizScore = pack.mcqs.reduce(
    (sum, q) => sum + (quizAnswers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <div
      data-testid="shared-study-pack-view"
      className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-indigo-600 min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <PathFlowLogo size={24} className="rounded-md" />
            <span>PathFlow AI</span>
          </button>

          {onSaveToWorkspace && (
            <button
              type="button"
              data-testid="shared-pack-save-btn"
              onClick={() => onSaveToWorkspace(pack)}
              className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Lưu vào PathFlow</span>
            </button>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {/* Legacy base64 disclosure */}
        {isLegacyBase64 && (
          <div
            data-testid="shared-pack-legacy-notice"
            className="rounded-xl border border-amber-300/80 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
          >
            <strong>Link chia sẻ kiểu cũ:</strong> dữ liệu nằm trực tiếp trong đường dẫn nên không thể thu hồi từ xa.
          </div>
        )}

        {/* Pack Header */}
        <section className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-2 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-2 py-0.5 rounded-full font-semibold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
              {pack.subjectTag}
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              Chia sẻ bởi: <strong data-testid="shared-pack-author">{sharedBy}</strong>
            </span>
            <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
              · Ôn miễn phí, không cần đăng nhập, 0 tốn lượt AI
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">{pack.title}</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tiến độ ôn tập của bạn được lưu riêng trên máy này ({knownIds.length}/{cards.length} thẻ đã thuộc).
          </p>

          {/* Mode Tabs */}
          <div className="flex flex-wrap gap-1.5 pt-2">
            <button
              type="button"
              onClick={() => setTab('flashcards')}
              className={`px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'flashcards'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Flashcard ({cards.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('quiz')}
              className={`px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'quiz'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Trắc nghiệm ({pack.mcqs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('summary')}
              className={`px-3.5 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                tab === 'summary'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Tóm tắt</span>
            </button>
          </div>
        </section>

        {/* Tab 1: Flashcards */}
        {tab === 'flashcards' && (
          <section className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 space-y-4 shadow-xs">
            {currentCard ? (
              <>
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>
                    Thẻ {safeIdx + 1} / {cards.length}
                  </span>
                  {knownSet.has(currentCard.id) && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã thuộc
                    </span>
                  )}
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  data-testid="shared-flashcard-surface"
                  onClick={() => setFlipped((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setFlipped((v) => !v);
                    }
                  }}
                  className="min-h-[190px] rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 p-5 flex flex-col justify-center gap-3 cursor-pointer select-none"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {flipped ? 'Đáp án' : 'Câu hỏi · Chạm để lật'}
                  </p>
                  <p className="text-sm sm:text-base font-bold leading-relaxed text-zinc-900 dark:text-zinc-50">
                    {flipped ? currentCard.answer : currentCard.question}
                  </p>
                  {!flipped && currentCard.hint && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Gợi ý: {currentCard.hint}
                    </p>
                  )}
                  {flipped && currentCard.sourceQuote && (
                    <p
                      data-testid="shared-card-source-quote"
                      className="text-xs italic text-indigo-700 dark:text-indigo-300 border-t border-indigo-200/60 dark:border-indigo-500/20 pt-2"
                    >
                      Trích dẫn{currentCard.sourcePage ? ` (Trang ${currentCard.sourcePage})` : ''}: &ldquo;{currentCard.sourceQuote}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeIdx === 0}
                      onClick={() => {
                        setFlipped(false);
                        setCardIdx((i) => Math.max(0, i - 1));
                      }}
                      className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 disabled:opacity-40"
                    >
                      ← Trước
                    </button>
                    <button
                      type="button"
                      disabled={safeIdx >= cards.length - 1}
                      onClick={() => {
                        setFlipped(false);
                        setCardIdx((i) => Math.min(cards.length - 1, i + 1));
                      }}
                      className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 disabled:opacity-40"
                    >
                      Tiếp →
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="shared-card-review-again-btn"
                      onClick={() => toggleKnown(currentCard.id, false)}
                      className="px-3 py-2 min-h-[44px] rounded-xl text-xs font-semibold border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300"
                    >
                      Cần ôn lại
                    </button>
                    <button
                      type="button"
                      data-testid="shared-card-mark-known-btn"
                      onClick={() => toggleKnown(currentCard.id, true)}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Đã thuộc ✓
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-zinc-500">Bộ ôn này chưa có Flashcard.</p>
            )}
          </section>
        )}

        {/* Tab 2: Quiz */}
        {tab === 'quiz' && (
          <section className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-4 shadow-xs">
            {pack.mcqs.map((q, idx) => (
              <div key={q.id} className="space-y-2 pb-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
                <p className="text-xs sm:text-sm font-bold">
                  Câu {idx + 1}: {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = quizAnswers[q.id] === optIdx;
                    const isRight = quizSubmitted && optIdx === q.correctIndex;
                    const isWrong = quizSubmitted && selected && optIdx !== q.correctIndex;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`px-3 py-2 min-h-[44px] rounded-xl text-left text-xs border transition-colors ${
                          isRight
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-100 font-semibold'
                            : isWrong
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/20 text-rose-900 dark:text-rose-100'
                            : selected
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && q.explanation && (
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    Giải thích: {q.explanation}
                  </p>
                )}
              </div>
            ))}

            {pack.mcqs.length > 0 && (
              <div className="flex items-center justify-between gap-2 pt-1">
                {quizSubmitted ? (
                  <>
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Kết quả: {quizScore}/{pack.mcqs.length} câu đúng
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="px-3.5 py-2 min-h-[44px] rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Làm lại
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuizSubmitted(true)}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    Chấm điểm
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Summary */}
        {tab === 'summary' && (
          <section className="rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-4 shadow-xs">
            {pack.summaryBullets.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Tóm tắt ý chính
                </h2>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200">
                  {pack.summaryBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
            {pack.keyTerms.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Thuật ngữ trọng tâm
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {pack.keyTerms.map((k, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs"
                    >
                      <p className="font-bold text-indigo-700 dark:text-indigo-300">{k.term}</p>
                      <p className="text-zinc-600 dark:text-zinc-300 mt-0.5">{k.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
