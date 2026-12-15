import React, { useMemo, useState } from 'react';
import {
  Users,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  CalendarPlus,
  Trash2,
  Plus,
} from 'lucide-react';
import { TimelineBlock, UserAccount } from '../types';
import {
  formatDurationVi,
  formatFullDateVi,
  formatMinutesToTime,
  formatShortDateVi,
  getWeekDates,
} from '../utils/date';
import {
  AnonymousBusySchedule,
  CommonFreeSlot,
  createSampleFriendBusySchedule,
  decodeAnonymousBusyCode,
  encodeAnonymousBusyCode,
  findCommonFreeSlots,
} from '../utils/freeSlotShare';
import { Modal } from './Modal';

interface FreeSlotModalProps {
  open: boolean;
  onClose: () => void;
  account: UserAccount;
  blocks: TimelineBlock[];
  selectedDate: string;
  initialFriendCode?: string;
  onBookCommonSlot: (payload: {
    date: string;
    title: string;
    startMinute: number;
    durationMinutes: number;
  }) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const FreeSlotModal: React.FC<FreeSlotModalProps> = ({
  open,
  onClose,
  account,
  blocks,
  selectedDate,
  initialFriendCode,
  onBookCommonSlot,
  onNotify,
}) => {
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const myShare = useMemo(
    () => encodeAnonymousBusyCode(blocks, weekDates, account.displayName),
    [blocks, weekDates, account.displayName]
  );

  const [friends, setFriends] = useState<AnonymousBusySchedule[]>(() => {
    if (!initialFriendCode) return [];
    const parsed = decodeAnonymousBusyCode(initialFriendCode);
    return parsed ? [parsed] : [];
  });
  const [codeInput, setCodeInput] = useState('');
  const [minDuration, setMinDuration] = useState(120);
  const [copiedLink, setCopiedLink] = useState(false);

  const commonSlots = useMemo(
    () => findCommonFreeSlots(blocks, friends, weekDates, minDuration),
    [blocks, friends, weekDates, minDuration]
  );

  const handleCopyMyLink = async () => {
    try {
      await navigator.clipboard.writeText(myShare.url);
      setCopiedLink(true);
      onNotify('Đã sao chép link lịch rảnh ẩn danh! Gửi cho bạn bè hoặc người yêu để ghép giờ nhé.');
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      onNotify('Không sao chép tự động được, hãy chọn mã bên dưới.', 'error');
    }
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = decodeAnonymousBusyCode(codeInput);
    if (!parsed) {
      onNotify('Mã hoặc đường dẫn lịch rảnh không hợp lệ (bắt đầu bằng PFSL-...).', 'error');
      return;
    }
    setFriends((prev) => [...prev, parsed]);
    setCodeInput('');
    onNotify(`Đã ghép lịch ẩn danh của "${parsed.n}"!`);
  };

  const handleAddDemoFriend = () => {
    setFriends((prev) => [
      ...prev,
      createSampleFriendBusySchedule(weekDates[0]),
    ]);
    onNotify('Đã ghép thử lịch của 1 người bạn mẫu để bạn xem gợi ý giờ rảnh chung!');
  };

  const handleBookSlot = (slot: CommonFreeSlot) => {
    const names = friends.map((f) => f.n).join(', ');
    const dur = Math.min(slot.durationMinutes, Math.max(minDuration, 120));
    onBookCommonSlot({
      date: slot.date,
      title: names ? `Hẹn gặp / Đi chơi cùng ${names}` : 'Hẹn gặp nhóm / Đi chơi chung',
      startMinute: slot.startMinute,
      durationMinutes: dur,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tìm giờ rảnh chung (Chốt kèo / Học nhóm)"
      subtitle={`Tuần ${formatShortDateVi(weekDates[0])} → ${formatShortDateVi(weekDates[6])}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Step 1: Share my anonymous busy code */}
        <div className="p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Bước 1: Gửi link lịch rảnh ẩn danh của bạn cho bạn bè / người yêu
              </p>
              <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                Bảo mật 100%: Link chỉ chứa các khung giờ Bận/Trống, <strong>ẩn hoàn toàn</strong> tên môn học, công việc và ghi chú riêng.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyMyLink}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Đã sao chép
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Link rảnh
                </>
              )}
            </button>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-indigo-100 dark:border-zinc-800 text-[10px] font-mono text-zinc-500 truncate">
            {myShare.url}
          </div>
        </div>

        {/* Step 2: Paste friend's code */}
        <form onSubmit={handleAddFriend} className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-pink-500" />
              Bước 2: Dán link hoặc mã PFSL-... của bạn bè ({friends.length} người đã ghép)
            </label>
            <button
              type="button"
              onClick={handleAddDemoFriend}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              + Ghép thử bạn mẫu (Demo)
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Dán link ?free_slot=PFSL-... hoặc mã PFSL-... của bạn bè vào đây"
              className="flex-1 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" /> Ghép
            </button>
          </div>

          {friends.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {friends.map((fr, i) => (
                <span
                  key={`${fr.n}_${i}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-pink-50 dark:bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-200/80 dark:border-pink-500/30"
                >
                  <span>
                    {fr.n} ({fr.b.length} khung bận)
                  </span>
                  <button
                    type="button"
                    onClick={() => setFriends((prev) => prev.filter((_, idx) => idx !== i))}
                    className="hover:text-rose-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </form>

        {/* Step 3: Recommended Common Free Slots */}
        <div className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Gợi ý khung giờ rảnh chung đẹp nhất ({commonSlots.length})
            </p>
            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-zinc-400">Tối thiểu:</span>
              {[60, 90, 120, 180].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinDuration(m)}
                  className={`px-2 py-0.5 rounded-md border ${
                    minDuration === m
                      ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {formatDurationVi(m)}
                </button>
              ))}
            </div>
          </div>

          {commonSlots.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400">
              Không tìm thấy khung giờ trống liên tục ≥ {formatDurationVi(minDuration)} trong tuần này. Hãy giảm thời lượng tối thiểu hoặc chuyển sang tuần sau!
            </div>
          ) : (
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {commonSlots.map((slot) => (
                <div
                  key={`${slot.date}_${slot.startMinute}`}
                  className="px-3.5 py-2.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatFullDateVi(slot.date)}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                        {slot.label}
                      </span>
                    </div>
                    <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold tabular-nums mt-0.5">
                      {formatMinutesToTime(slot.startMinute)} –{' '}
                      {formatMinutesToTime(slot.endMinute)} ({formatDurationVi(slot.durationMinutes)} trống)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookSlot(slot)}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-pink-600 text-white hover:bg-pink-700 transition-colors"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Chốt kèo này</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
