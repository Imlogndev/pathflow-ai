import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  QrCode,
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  Zap,
  Gift,
} from 'lucide-react';
import { DemoPaymentOrder, ProPlanCode, UserAccount } from '../types';
import { PRICING_TIERS, isAccountPro } from '../utils/planLimits';
import { addDays, createId, getTodayKey } from '../utils/date';
import { buildReferralInviteUrl, generateReferralCode } from '../utils/referral';
import { canShowExternalWebCheckout } from '../utils/platform';
import { Modal } from './Modal';

export const DEMO_ORDERS_STORAGE_KEY = 'pathflow_demo_payment_orders_v1';

export function loadDemoOrders(): DemoPaymentOrder[] {
  try {
    const raw = localStorage.getItem(DEMO_ORDERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DemoPaymentOrder[]) : [];
  } catch {
    return [];
  }
}

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  onDemoActivatePro?: (expiresAt: string, order: DemoPaymentOrder) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  onClose,
  account,
  onDemoActivatePro,
  onNotify,
}) => {
  const isPro = isAccountPro(account);
  const allowExternalWebCheckout = canShowExternalWebCheckout();
  const [selectedPlanId, setSelectedPlanId] = useState<ProPlanCode>('pro-semester');
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [simulatingPay, setSimulatingPay] = useState(false);
  const [sandboxSuccessOrder, setSandboxSuccessOrder] = useState<DemoPaymentOrder | null>(
    null
  );
  const [livePaymentInfo, setLivePaymentInfo] = useState<{
    mode: 'live' | 'sandbox-demo';
    bankId?: string | null;
    accountNo?: string | null;
    accountName?: string | null;
  }>({ mode: 'sandbox-demo' });

  useEffect(() => {
    if (!open) return;
    fetch('/api/payment')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res && res.mode) setLivePaymentInfo(res);
      })
      .catch(() => {
        // Fallback to sandbox demo
      });
  }, [open]);

  const selectedTier =
    PRICING_TIERS.find((t) => t.id === selectedPlanId) ?? PRICING_TIERS[2];
  const amountVnd = selectedTier.amountVnd || 69000;
  const durationDays = selectedTier.durationDays || 90;
  const memoTag = selectedTier.memoTag || 'HK';

  const transferMemo = `PATHFLOW ${memoTag} ${account.username
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 14)}`;

  const liveVietQrUrl =
    livePaymentInfo.mode === 'live' &&
    livePaymentInfo.bankId &&
    livePaymentInfo.accountNo
      ? `https://img.vietqr.io/image/${encodeURIComponent(
          livePaymentInfo.bankId
        )}-${encodeURIComponent(
          livePaymentInfo.accountNo
        )}-compact2.png?amount=${amountVnd}&addInfo=${encodeURIComponent(
          transferMemo
        )}${
          livePaymentInfo.accountName
            ? `&accountName=${encodeURIComponent(livePaymentInfo.accountName)}`
            : ''
        }`
      : null;

  const handleSimulateSandboxPayment = () => {
    if (simulatingPay) return;
    setSimulatingPay(true);
    setTimeout(() => {
      const expiresAt = addDays(getTodayKey(), durationDays);
      const order: DemoPaymentOrder = {
        id: createId('ord'),
        orderCode: `DEMO_${Date.now().toString(36).toUpperCase().slice(-6)}`,
        planCode: selectedPlanId,
        amountVnd,
        status: 'paid',
        createdAt: new Date().toISOString(),
        username: account.username,
      };
      try {
        const prev = loadDemoOrders();
        localStorage.setItem(
          DEMO_ORDERS_STORAGE_KEY,
          JSON.stringify([order, ...prev].slice(0, 30))
        );
      } catch {
        // Ignore storage error
      }
      setSandboxSuccessOrder(order);
      setSimulatingPay(false);
      if (onDemoActivatePro) {
        onDemoActivatePro(expiresAt, order);
      }
    }, 1200);
  };

  const handleCopyMemo = async () => {
    try {
      await navigator.clipboard.writeText(transferMemo);
      setCopiedMemo(true);
      onNotify(`Đã sao chép nội dung chuyển khoản: ${transferMemo}`);
      setTimeout(() => setCopiedMemo(false), 2400);
    } catch {
      onNotify('Hãy sao chép mã chuyển khoản thủ công.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nâng cấp PathFlow Pro"
      subtitle="Mở khóa toàn bộ sức mạnh Gemini AI, Flashcard Active Recall & Lộ trình không giới hạn"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {isPro && (
          <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Tài khoản <strong>{account.displayName}</strong> hiện đang ở gói{' '}
              <strong>{account.role === 'admin' ? 'Admin · Pro vĩnh viễn' : 'PathFlow Pro'}</strong>
              {account.planExpiresAt ? ` (Hạn đến ${account.planExpiresAt})` : ''}. Bạn được sử dụng không giới hạn toàn bộ tính năng!
            </span>
          </div>
        )}

        {/* Pricing Cards (Pro Tiers) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRICING_TIERS.filter((t) => t.tier === 'pro').map((tier) => {
            const isSelected = selectedPlanId === tier.id;
            return (
              <div
                key={tier.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/25 ring-1 ring-indigo-500/30'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                      {tier.name}
                    </h3>
                    {tier.badge && (
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-600 text-white shrink-0">
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
                      {tier.priceLabel}
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block">
                      {tier.periodLabel}
                    </span>
                  </div>
                  <ul className="space-y-1 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    {tier.features.slice(0, 4).map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPlanId(tier.id as ProPlanCode)}
                  className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15'
                  }`}
                >
                  {isSelected ? 'Đang chọn' : 'Chọn gói'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Free 7-day Pro via Referral Strip */}
        <div className="p-3 rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <Gift className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Muốn dùng thử miễn phí? Gửi link mời (<code>{generateReferralCode(account.username)}</code>) cho bạn bè để nhận <strong>7 ngày Pro + 200 điểm</strong>!
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(buildReferralInviteUrl(account.username));
                onNotify('Đã sao chép link mời nhận 7 ngày Pro miễn phí!');
              } catch {
                onNotify('Hãy sao chép mã giới thiệu thủ công.', 'error');
              }
            }}
            className="shrink-0 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px]"
          >
            Chép link mời
          </button>
        </div>

        {/* VietQR / Instant Activation Instructions (Web/PWA only — strictly hidden on Native Google Play / Apple Store builds for 100% policy compliance) */}
        {allowExternalWebCheckout ? (
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Kích hoạt gói {selectedTier.name} ({amountVnd.toLocaleString('vi-VN')}đ / {durationDays} ngày) qua VietQR
            </p>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              {liveVietQrUrl ? 'VietQR Live 24/7' : 'Không tự gia hạn · An toàn'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            {/* Visual VietQR Live or Sandbox Preview Card */}
            <div className="sm:col-span-4 p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center text-center gap-1.5">
              {liveVietQrUrl ? (
                <img
                  src={liveVietQrUrl}
                  alt="Mã VietQR thanh toán PathFlow Pro"
                  className="w-36 h-36 object-contain rounded-lg"
                />
              ) : (
                <div className="w-28 h-28 rounded-lg bg-zinc-950 p-2 grid grid-cols-5 grid-rows-5 gap-1">
                  {[
                    1, 1, 1, 0, 1,
                    1, 0, 1, 1, 0,
                    1, 1, 0, 1, 1,
                    0, 1, 1, 0, 1,
                    1, 0, 1, 1, 1,
                  ].map((cell, i) => (
                    <span
                      key={i}
                      className={`rounded-[2px] ${
                        cell ? 'bg-white' : 'bg-indigo-500/30'
                      }`}
                    />
                  ))}
                </div>
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                VietQR · {amountVnd.toLocaleString('vi-VN')}đ
              </span>
              <span className="text-[10px] text-zinc-400">
                {liveVietQrUrl
                  ? `${livePaymentInfo.bankId} · ${livePaymentInfo.accountNo}`
                  : 'Chế độ Demo Sandbox'}
              </span>
            </div>

            <div className="sm:col-span-8 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800">
                <div className="text-xs space-y-0.5">
                  <p className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                    Nội dung chuyển khoản tự nhận diện Webhook:
                  </p>
                  <p className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                    {transferMemo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyMemo}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
                >
                  {copiedMemo ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Sao chép mã
                    </>
                  )}
                </button>
              </div>

              {sandboxSuccessOrder ? (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>
                    <strong>Webhook Demo thành công!</strong> Đơn{' '}
                    <code>{sandboxSuccessOrder.orderCode}</code> (
                    {sandboxSuccessOrder.amountVnd.toLocaleString('vi-VN')}đ) đã tự kích hoạt gói Pro và ghi vào thống kê Admin.
                  </span>
                </div>
              ) : livePaymentInfo.mode === 'live' ? (
                <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>
                    Hệ thống đang ở chế độ <strong>VietQR Live</strong> — chuyển khoản đúng nội dung phía trên để hệ thống tự động kích hoạt Pro trong 3–10 giây.
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={simulatingPay}
                  onClick={handleSimulateSandboxPayment}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                >
                  {simulatingPay ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xác nhận Webhook VietQR (3s)...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>
                        Mô phỏng thanh toán thành công (Demo Sandbox ·{' '}
                        {amountVnd.toLocaleString('vi-VN')}đ)
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5 leading-relaxed">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              API Webhook thật đã sẵn sàng tại <code>/api/payment</code> — chỉ cần gắn biến môi trường{' '}
              <code>VIETQR_BANK_ID</code>, <code>VIETQR_ACCOUNT_NO</code> và <code>SEPAY_WEBHOOK_SECRET</code> trên Vercel là chuyển ngay từ Sandbox Demo sang thu tiền tự động 24/7.
            </span>
          </p>
        </div>
        ) : (
        <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/20 space-y-2 text-xs text-zinc-700 dark:text-zinc-300">
          <p className="font-semibold text-indigo-800 dark:text-indigo-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
            Đồng bộ gói PathFlow Pro tự động qua tài khoản
          </p>
          <p className="leading-relaxed">
            Phiên bản ứng dụng di động tự động đồng bộ trạng thái gói Free / Pro theo tài khoản PathFlow của bạn. Bạn cũng có thể nhận 7 ngày dùng thử Pro miễn phí bằng cách chia sẻ mã giới thiệu cho bạn bè ở trên.
          </p>
        </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Đã hiểu</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
