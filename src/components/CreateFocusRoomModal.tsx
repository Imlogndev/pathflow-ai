import React, { useState } from 'react';
import { Globe, Lock, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import {
  STUDY_ROOM_VIBE_LIST,
  type StudyRoomThemeId,
} from '../utils/studyRooms247';
import {
  type CreateRoomInput,
  MAX_ACTIVE_USER_ROOMS,
} from '../services/focusRoomsService';

interface CreateFocusRoomModalProps {
  open: boolean;
  onClose: () => void;
  defaultCreatorName: string;
  userActiveRoomsCount: number;
  isAdmin: boolean;
  isGuest: boolean;
  submitting: boolean;
  onSubmit: (input: CreateRoomInput) => Promise<void>;
}

const RHYTHM_PRESETS = [
  { label: '25 / 5', sub: 'Pomodoro nhanh', focus: 25, brk: 5 },
  { label: '50 / 10', sub: 'Chuẩn học sâu', focus: 50, brk: 10 },
  { label: '90 / 20', sub: 'Ultradian dài', focus: 90, brk: 20 },
] as const;

export const CreateFocusRoomModal: React.FC<CreateFocusRoomModalProps> = ({
  open,
  onClose,
  defaultCreatorName,
  userActiveRoomsCount,
  isAdmin,
  isGuest,
  submitting,
  onSubmit,
}) => {
  const [name, setName] = useState(`Phòng học của ${defaultCreatorName.split(' ')[0] || 'tôi'}`);
  const [tagline, setTagline] = useState('');
  const [vibeId, setVibeId] = useState<StudyRoomThemeId>('rain-cafe');
  const [focusMinutes, setFocusMinutes] = useState(50);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSubmit({
      name: name.trim(),
      tagline: tagline.trim() || undefined,
      vibeId,
      focusMinutes,
      breakMinutes,
      visibility,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tạo phòng học chung mới"
      subtitle="Mở phòng theo concept yêu thích — Cam & Mic mặc định tắt để tiết kiệm băng thông"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} data-testid="create-focus-room-form" className="space-y-4">
        {/* Room Name & Tagline */}
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-1">
              Tên phòng học *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              data-testid="create-room-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Ôn thi Giải tích K20 · Học nghiêm túc"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-1">
              Mô tả ngắn / Nội quy nhẹ (tùy chọn)
            </label>
            <input
              type="text"
              maxLength={120}
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="VD: Không mở mic khi chưa tới giờ nghỉ · Cùng chốt xong đề cương"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {/* Vibe Picker (6 concepts GenZ -> Classic) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            Concept / Không gian phòng
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {STUDY_ROOM_VIBE_LIST.map((v) => {
              const selected = vibeId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVibeId(v.id)}
                  className={`min-h-[46px] p-2 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-100'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
                  }`}
                >
                  <p className="text-xs font-bold truncate">
                    {v.emoji} {v.label}
                  </p>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{v.conceptTag}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Rhythm Presets + Custom */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            Nhịp đồng hồ chung (Học / Nghỉ)
          </label>
          <div className="grid grid-cols-3 gap-2">
            {RHYTHM_PRESETS.map((p) => {
              const active = focusMinutes === p.focus && breakMinutes === p.brk;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setFocusMinutes(p.focus);
                    setBreakMinutes(p.brk);
                  }}
                  className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-center transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <p className="text-xs font-bold">{p.label}p</p>
                  <p className={`text-[10px] ${active ? 'text-indigo-100' : 'text-zinc-400'}`}>
                    {p.sub}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 text-xs">
              <span className="text-zinc-500">Học (phút):</span>
              <input
                type="number"
                min={5}
                max={180}
                value={focusMinutes}
                onChange={(e) => setFocusMinutes(Math.max(5, Math.min(180, Number(e.target.value) || 25)))}
                className="w-16 text-right font-bold bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none"
              />
            </label>
            <label className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 text-xs">
              <span className="text-zinc-500">Nghỉ (phút):</span>
              <input
                type="number"
                min={1}
                max={60}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Math.max(1, Math.min(60, Number(e.target.value) || 5)))}
                className="w-16 text-right font-bold bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Visibility Toggle: Public vs Private */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            Chế độ hiển thị
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="create-room-visibility-public"
              onClick={() => setVisibility('public')}
              className={`min-h-[52px] p-2.5 rounded-xl border text-left flex items-start gap-2 transition-colors ${
                visibility === 'public'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-100'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
              <div className="min-w-0">
                <p className="text-xs font-bold">Công khai</p>
                <p className="text-[10px] opacity-80 leading-snug">
                  Hiện trên sảnh để nhiều bạn cùng vào học
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="create-room-visibility-private"
              onClick={() => setVisibility('private')}
              className={`min-h-[52px] p-2.5 rounded-xl border text-left flex items-start gap-2 transition-colors ${
                visibility === 'private'
                  ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/15 text-violet-900 dark:text-violet-100'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-violet-500" />
              <div className="min-w-0">
                <p className="text-xs font-bold">Riêng tư</p>
                <p className="text-[10px] opacity-80 leading-snug">
                  Ẩn khỏi sảnh · Chỉ vào bằng link/mã mời
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Quota info */}
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {isGuest
            ? 'Đang ở Chế độ Khách: phòng sẽ lưu cục bộ trên máy này. Đăng nhập miễn phí để mở phòng đồng bộ Cloud cho bạn bè vào chung.'
            : isAdmin
            ? 'Tài khoản Admin không giới hạn số phòng.'
            : `Hạn mức phòng đang mở của bạn: ${userActiveRoomsCount}/${MAX_ACTIVE_USER_ROOMS} phòng.`}
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting || name.trim().length < 2}
            data-testid="create-room-submit-btn"
            className="min-h-[42px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{submitting ? 'Đang tạo phòng...' : 'Mở phòng & Vào học ngay'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
