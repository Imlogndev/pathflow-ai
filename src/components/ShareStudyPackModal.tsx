import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Link2,
  Loader2,
  LogIn,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { StudyPack } from '../types';
import {
  buildRevocableShareUrl,
  createRevocableStudyPackShare,
  loadLocalPackShareMeta,
  revokeStudyPackShareLink,
} from '../utils/studyPackShare';
import { sanitizePublicAuthorName } from '../services/studyStudioService';

interface ShareStudyPackModalProps {
  open: boolean;
  onClose: () => void;
  pack: StudyPack | null;
  userId: string;
  authorName: string;
  isGuest: boolean;
  onRequestSignIn?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const ShareStudyPackModal: React.FC<ShareStudyPackModalProps> = ({
  open,
  onClose,
  pack,
  userId,
  authorName,
  isGuest,
  onRequestSignIn,
  onNotify,
}) => {
  const [includeQuotes, setIncludeQuotes] = useState(true);
  const [includeAuthorName, setIncludeAuthorName] = useState(true);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !pack) return;
    const saved = loadLocalPackShareMeta(pack.id);
    setActiveToken(saved?.token ?? null);
    setIncludeQuotes(saved ? saved.includeQuotes : true);
    setIncludeAuthorName(saved ? saved.includeAuthorName : true);
    setErrorMsg(null);
    setCopied(false);
  }, [open, pack]);

  if (!open || !pack) return null;

  const safeAuthor = sanitizePublicAuthorName(authorName);
  const previewAuthor = includeAuthorName ? safeAuthor : 'Bạn cùng lớp';
  const shareUrl = activeToken ? buildRevocableShareUrl(activeToken) : null;

  const handleCreateOrUpdateLink = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await createRevocableStudyPackShare({
        userId,
        pack,
        authorName: safeAuthor,
        includeQuotes,
        includeAuthorName,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setActiveToken(res.token);
      try {
        await navigator.clipboard.writeText(res.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        onNotify('Đã tạo & sao chép link chia sẻ bộ ôn thi!');
      } catch {
        onNotify('Đã tạo link chia sẻ bộ ôn thi — hãy sao chép đường dẫn bên dưới.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    setRevoking(true);
    setErrorMsg(null);
    try {
      const res = await revokeStudyPackShareLink(pack.id);
      if (!res.ok) {
        setErrorMsg(res.error || 'Không thu hồi được link lúc này.');
        return;
      }
      setActiveToken(null);
      setCopied(false);
      onNotify('Đã thu hồi link chia sẻ — mọi lượt mở mới sẽ bị chặn ngay.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div
      className="pf-backdrop-fade fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chia sẻ bộ ôn thi qua link"
      data-testid="share-study-pack-modal"
    >
      <div
        className="pf-modal-enter pf-modal-panel w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Chia sẻ bộ ôn qua link
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Người nhận xem &amp; ôn đủ toàn bộ thẻ không cần đăng nhập, không tốn lượt AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-2 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isGuest ? (
          <div
            data-testid="share-guest-signin-prompt"
            className="rounded-xl border border-indigo-200 dark:border-indigo-500/35 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-indigo-950 dark:text-indigo-100">
              Đăng nhập tài khoản Cloud miễn phí để tạo link chia sẻ có thể thu hồi.
            </p>
            <p className="text-[11px] text-indigo-800/90 dark:text-indigo-300/90 leading-relaxed">
              Chỉ chủ sở hữu đã đăng nhập mới có quyền tạo và thu hồi link chia sẻ bộ ôn thi. Bộ ôn hiện có của bạn vẫn được giữ nguyên khi đăng nhập.
            </p>
            {onRequestSignIn && (
              <button
                type="button"
                data-testid="share-modal-signin-btn"
                onClick={() => {
                  onClose();
                  onRequestSignIn();
                }}
                className="px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập để chia sẻ</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Privacy toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer text-xs">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Hiện tên người chia sẻ
                </span>
                <input
                  type="checkbox"
                  data-testid="share-toggle-author"
                  checked={includeAuthorName}
                  onChange={(e) => setIncludeAuthorName(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 cursor-pointer text-xs">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Hiện trích dẫn từ tài liệu
                </span>
                <input
                  type="checkbox"
                  data-testid="share-toggle-quotes"
                  checked={includeQuotes}
                  onChange={(e) => setIncludeQuotes(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
            </div>

            {/* Live Preview of exactly what recipient will see */}
            <div
              data-testid="share-preview-box"
              className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="font-bold uppercase tracking-wider">Xem trước người nhận thấy</span>
                <span>
                  {pack.flashcards.length} thẻ · {pack.mcqs.length} câu trắc nghiệm
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{pack.title}</p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  Chia sẻ bởi: <strong data-testid="share-preview-author">{previewAuthor}</strong> · {pack.subjectTag}
                </p>
              </div>

              {pack.summaryBullets.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    Tóm tắt ({pack.summaryBullets.length} ý):
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-zinc-600 dark:text-zinc-400">
                    {pack.summaryBullets.slice(0, 2).map((b, i) => (
                      <li key={i} className="line-clamp-2">
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {pack.flashcards[0] && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5 space-y-1 text-[11px]">
                  <p className="font-semibold text-zinc-800 dark:text-zinc-100">
                    Thẻ mẫu: {pack.flashcards[0].question}
                  </p>
                  <p className="text-zinc-600 dark:text-zinc-300">
                    Đáp án: {pack.flashcards[0].answer}
                  </p>
                  {includeQuotes && pack.flashcards[0].sourceQuote ? (
                    <p
                      data-testid="share-preview-quote"
                      className="text-[10.5px] italic text-indigo-700 dark:text-indigo-300"
                    >
                      Trích dẫn{pack.flashcards[0].sourcePage ? ` (Trang ${pack.flashcards[0].sourcePage})` : ''}: &ldquo;{pack.flashcards[0].sourceQuote}&rdquo;
                    </p>
                  ) : (
                    <p
                      data-testid="share-preview-no-quote"
                      className="text-[10.5px] text-zinc-400 dark:text-zinc-500"
                    >
                      (Đã ẩn trích dẫn từ tài liệu gốc)
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Required safety & sync disclosures */}
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/25 p-3 space-y-1 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                Lưu ý trước khi chia sẻ:
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Không chia sẻ đề thi mật hoặc tài liệu bạn không được phép chia sẻ.</li>
                <li>Nếu bạn sửa bộ ôn sau này, người mở link sẽ thấy phiên bản mới nhất.</li>
                <li>Thu hồi link chỉ chặn các lượt mở mới, không xóa bản người khác đã lưu về máy.</li>
              </ul>
            </div>

            {errorMsg && (
              <div
                role="alert"
                data-testid="share-error-alert"
                className="rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Active link box */}
            {shareUrl && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 space-y-2">
                <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                  Link chia sẻ đang hoạt động:
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    data-testid="share-active-url-input"
                    value={shareUrl}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-800 text-zinc-800 dark:text-zinc-200"
                  />
                  <button
                    type="button"
                    data-testid="share-copy-url-btn"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                        onNotify('Đã sao chép link chia sẻ!');
                      } catch {
                        onNotify('Hãy chọn và sao chép link trong ô trên.');
                      }
                    }}
                    className="shrink-0 px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Đã copy' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {activeToken ? (
                <button
                  type="button"
                  data-testid="share-revoke-btn"
                  disabled={revoking || busy}
                  onClick={() => void handleRevoke()}
                  className="px-3.5 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {revoking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Thu hồi link</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                data-testid="share-create-btn"
                disabled={busy || revoking}
                onClick={() => void handleCreateOrUpdateLink()}
                className="px-4 py-2.5 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>
                  {activeToken ? 'Cập nhật tùy chọn & sao chép link' : 'Tạo & sao chép link chia sẻ'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
