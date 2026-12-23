import React, { useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles,
  Lock,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { PathFlowLogo } from './PathFlowLogo';
import { LegalPageSlug } from '../utils/legalRoutes';
import { UserAccount } from '../types';

interface LegalPagesViewProps {
  page: LegalPageSlug;
  activeAccount: UserAccount | null;
  onNavigateLegal: (slug: LegalPageSlug) => void;
  onBackHome: () => void;
  onDeleteAccountConfirmed: () => Promise<{ ok: boolean; message: string }>;
  onWipeLocalGuestData: () => void;
}

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  activeAccount,
  onNavigateLegal,
  onBackHome,
  onDeleteAccountConfirmed,
  onWipeLocalGuestData,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleConfirmDelete = async () => {
    if (confirmText.trim().toUpperCase() !== 'XOA') return;
    setDeleting(true);
    setResultMsg(null);
    try {
      const res = await onDeleteAccountConfirmed();
      setResultMsg({ ok: res.ok, text: res.message });
      if (res.ok) setConfirmText('');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="w-4 h-4" />
            <PathFlowLogo size={22} />
            <span>Quay lại {APP_CONFIG.appName}</span>
          </button>

          <div className="flex items-center gap-1 text-xs">
            {(
              [
                { id: 'privacy', label: 'Quyền riêng tư' },
                { id: 'terms', label: 'Điều khoản' },
                { id: 'delete-account', label: 'Xóa tài khoản' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigateLegal(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  page === tab.id
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 space-y-6 shadow-sm">
          {page === 'privacy' && (
            <>
              <div className="space-y-2 border-b border-zinc-100 dark:border-zinc-800 pb-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Privacy Policy · Google Play Data Safety &amp; GDPR Compliant</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Chính sách Quyền riêng tư (Privacy Policy)
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Áp dụng cho {APP_CONFIG.appName} (Web, PWA, Android App ID{' '}
                  <code>{APP_CONFIG.appId}</code> và Chrome Extension) · Cập nhật: 12/2026
                </p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    1. Dữ liệu chúng tôi thu thập (Data Collected)
                  </h2>
                  <p>
                    {APP_CONFIG.appName} chỉ thu thập dữ liệu tối thiểu để vận hành không gian lập kế hoạch cá nhân của bạn:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Thông tin tài khoản</strong>: Tên hiển thị, tên đăng nhập hoặc Email (khi đăng ký hoặc đăng nhập Google OAuth). Bạn hoàn toàn có thể dùng <em>Chế độ Trải nghiệm (Guest Mode)</em> lưu cục bộ trên máy mà không cần gửi Email.
                    </li>
                    <li>
                      <strong>Dữ liệu học tập &amp; lịch trình</strong>: Lộ trình, bài học, thẻ Flashcard SM-2, khung giờ Timeline, điểm thưởng và cấu hình thói quen do chính bạn tạo.
                    </li>
                    <li>
                      <strong>Xử lý tài liệu PDF/Slide cục bộ</strong>: Khi bạn tải lên file PDF/Slide, văn bản được trích xuất trực tiếp trên trình duyệt/thiết bị của bạn — tệp PDF gốc không bị lưu trữ công khai.
                    </li>
                  </ul>
                </section>

                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    2. Bảo mật &amp; Cách ly dữ liệu (Security &amp; Isolation)
                  </h2>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Mọi kết nối đều mã hóa bắt buộc bằng <strong>HTTPS / TLS (HSTS)</strong>.</li>
                    <li>Cơ sở dữ liệu Supabase Cloud áp dụng <strong>Row-Level Security (RLS)</strong> tách biệt tuyệt đối theo từng tài khoản — không người dùng nào đọc được dữ liệu của người khác.</li>
                    <li>Tính năng <strong>Tìm giờ rảnh chung</strong> chỉ mã hóa khung giờ bận ẩn danh <code>[thứ, phút bắt đầu, phút kết thúc]</code>, tuyệt đối không xuất tên sự kiện, tiêu đề hay ghi chú cá nhân.</li>
                    <li>Chúng tôi <strong>không bán dữ liệu cá nhân</strong> và <strong>không chạy quảng cáo theo dõi bên thứ ba</strong>.</li>
                  </ul>
                </section>

                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    3. Quyền xuất &amp; xóa dữ liệu của bạn (User Rights &amp; Deletion)
                  </h2>
                  <p>
                    Bạn có quyền xuất toàn bộ dữ liệu sang định dạng JSON / Calendar (<code>.ics</code>) bất cứ lúc nào, và có quyền{' '}
                    <button
                      type="button"
                      onClick={() => onNavigateLegal('delete-account')}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold underline"
                    >
                      xóa vĩnh viễn tài khoản và toàn bộ dữ liệu ngay lập tức
                    </button>
                    .
                  </p>
                </section>

                <section className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-indigo-500" />
                    English Summary (For International &amp; Store Reviewers)
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {APP_CONFIG.appName} (<code>{APP_CONFIG.appId}</code>) collects only minimal account credentials (email/display name) and user-created study/work schedules. All cloud workspaces are encrypted in transit via HTTPS and strictly isolated via Supabase Row-Level Security (RLS). We never sell personal data or display third-party ads. Users can export their data or permanently delete their account and all associated cloud records anytime at{' '}
                    <code>{APP_CONFIG.appUrl}/delete-account</code> or inside Profile settings. Contact:{' '}
                    <code>{APP_CONFIG.supportEmail}</code>.
                  </p>
                </section>
              </div>
            </>
          )}

          {page === 'terms' && (
            <>
              <div className="space-y-2 border-b border-zinc-100 dark:border-zinc-800 pb-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <FileText className="w-4 h-4" />
                  <span>Terms of Service</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Điều khoản Sử dụng (Terms of Service)
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Hiệu lực cho mọi nền tảng {APP_CONFIG.appName} · Cập nhật: 12/2026
                </p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    1. Phạm vi dịch vụ
                  </h2>
                  <p>
                    {APP_CONFIG.appName} cung cấp công cụ lập lộ trình học tập/công việc, sắp xếp lịch trình khoa học, tạo thẻ ghi nhớ SM-2 và gợi ý học tập từ AI. Các nội dung do AI gợi ý mang tính tham khảo học thuật và lập kế hoạch; bạn giữ toàn quyền chỉnh sửa và quyết định lịch trình của mình.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    2. Gói Miễn phí &amp; PathFlow Pro
                  </h2>
                  <p>
                    Gói Free được cung cấp miễn phí không giới hạn thời gian. Các gói PathFlow Pro trên Web áp dụng hình thức thanh toán theo chu kỳ rõ ràng và <strong>không tự động trừ tiền gia hạn ẩn</strong>. Quyền lợi gói Pro gắn với tài khoản của bạn và tự động đồng bộ trên mọi thiết bị đăng nhập cùng tài khoản.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                    3. Quyền sở hữu dữ liệu &amp; Sử dụng hợp lệ
                  </h2>
                  <p>
                    Bạn giữ 100% quyền sở hữu đối với ghi chú, lộ trình và tài liệu cá nhân tải lên. Không sử dụng dịch vụ vào mục đích vi phạm pháp luật, gian lận thi cử hoặc tấn công hệ thống.
                  </p>
                </section>

                <section className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1">
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                    English Summary
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    By using {APP_CONFIG.appName}, you retain full ownership of your schedules and study materials. Free tier is available indefinitely; Pro subscriptions never auto-charge without explicit consent. Contact: <code>{APP_CONFIG.supportEmail}</code>.
                  </p>
                </section>
              </div>
            </>
          )}

          {page === 'delete-account' && (
            <>
              <div className="space-y-2 border-b border-zinc-100 dark:border-zinc-800 pb-5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <Trash2 className="w-4 h-4" />
                  <span>Account &amp; Data Deletion · Google Play &amp; GDPR</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Xóa Tài khoản &amp; Dữ liệu Vĩnh viễn
                </h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Tất cả dữ liệu lộ trình, Timeline, Flashcard SM-2, điểm thưởng và hồ sơ Cloud gắn với tài khoản sẽ bị xóa sạch ngay lập tức và không thể khôi phục.
                </p>
              </div>

              {resultMsg && (
                <div
                  className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
                    resultMsg.ok
                      ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-200'
                      : 'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/25 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {resultMsg.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  )}
                  <span>{resultMsg.text}</span>
                </div>
              )}

              {activeAccount ? (
                <div className="p-5 rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/40 dark:bg-rose-950/15 space-y-4">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                      Đang đăng nhập: {activeAccount.displayName} (@{activeAccount.username})
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Để xác nhận xóa vĩnh viễn tài khoản và toàn bộ dữ liệu liên quan, hãy gõ <code>XOA</code> vào ô bên dưới rồi bấm nút Xóa.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="Gõ XOA để xác nhận"
                      className="px-3.5 py-2 rounded-xl text-xs border border-rose-300 dark:border-rose-500/40 bg-white dark:bg-zinc-950 uppercase"
                    />
                    <button
                      type="button"
                      disabled={deleting || confirmText.trim().toUpperCase() !== 'XOA'}
                      onClick={handleConfirmDelete}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      {deleting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      Xóa vĩnh viễn tài khoản &amp; dữ liệu
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                  <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 space-y-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Cách xóa tài khoản Cloud của bạn (Self-Service Deletion)
                    </p>
                    <ol className="list-decimal pl-5 space-y-1 text-xs">
                      <li>Đăng nhập vào tài khoản {APP_CONFIG.appName} của bạn.</li>
                      <li>
                        Mở mục <strong>Hồ sơ &amp; Lịch cố định → Quyền riêng tư &amp; Xóa tài khoản</strong> (hoặc quay lại trang <code>/delete-account</code> này sau khi đăng nhập).
                      </li>
                      <li>Gõ <code>XOA</code> và xác nhận — toàn bộ dữ liệu Cloud &amp; Auth sẽ bị xóa ngay lập tức.</li>
                    </ol>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Đăng nhập để xóa tài khoản Cloud
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onWipeLocalGuestData();
                        setResultMsg({
                          ok: true,
                          text: 'Đã xóa sạch toàn bộ dữ liệu trải nghiệm (Guest / LocalStorage) trên trình duyệt này.',
                        });
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      Xóa dữ liệu lưu cục bộ trên máy này
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};
