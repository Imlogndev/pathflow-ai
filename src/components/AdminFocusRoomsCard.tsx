import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Power, Radio, Save, Trash2 } from 'lucide-react';
import type { UserAccount } from '../types';
import {
  createFocusRoom,
  deleteFocusRoom,
  fetchLobbyFocusRooms,
  type FocusRoomRecord,
  updateFocusRoom,
} from '../services/focusRoomsService';
import {
  getStudyRoomVibe,
  STUDY_ROOM_VIBE_LIST,
  type StudyRoomThemeId,
} from '../utils/studyRooms247';

interface AdminFocusRoomsCardProps {
  currentAccount: UserAccount;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const AdminFocusRoomsCard: React.FC<AdminFocusRoomsCardProps> = ({
  currentAccount,
  onNotify,
}) => {
  const [rooms, setRooms] = useState<FocusRoomRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  // Add / Edit form
  const [formName, setFormName] = useState('');
  const [formTagline, setFormTagline] = useState('');
  const [formVibe, setFormVibe] = useState<StudyRoomThemeId>('rain-cafe');
  const [formFocus, setFormFocus] = useState(50);
  const [formBreak, setFormBreak] = useState(10);

  const reloadRooms = async () => {
    setLoading(true);
    try {
      const list = await fetchLobbyFocusRooms({ includeInactiveForAdmin: true });
      setRooms(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reloadRooms();
  }, []);

  const officialRooms = rooms.filter((r) => r.isOfficial);

  const startEdit = (room: FocusRoomRecord) => {
    setEditingCode(room.code);
    setFormName(room.name);
    setFormTagline(room.tagline);
    setFormVibe(room.vibeId);
    setFormFocus(room.focusMinutes);
    setFormBreak(room.breakMinutes);
  };

  const resetForm = () => {
    setEditingCode(null);
    setFormName('');
    setFormTagline('');
    setFormVibe('rain-cafe');
    setFormFocus(50);
    setFormBreak(10);
  };

  const handleSaveOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formName.trim().length < 2) {
      onNotify('Tên phòng mặc định cần ít nhất 2 ký tự.', 'error');
      return;
    }

    setSavingCode(editingCode || 'NEW');
    try {
      if (editingCode) {
        const res = await updateFocusRoom(editingCode, {
          name: formName.trim(),
          tagline: formTagline.trim(),
          vibeId: formVibe,
          focusMinutes: formFocus,
          breakMinutes: formBreak,
        });
        if (!res.ok) {
          onNotify(res.error, 'error');
          return;
        }
        onNotify(`Đã cập nhật phòng mặc định "${formName.trim()}"!`);
      } else {
        const res = await createFocusRoom({
          account: currentAccount,
          existingRooms: rooms,
          isGuest: false,
          input: {
            name: formName.trim(),
            tagline: formTagline.trim(),
            vibeId: formVibe,
            focusMinutes: formFocus,
            breakMinutes: formBreak,
            visibility: 'public',
            isOfficial: true,
            sortOrder: officialRooms.length + 1,
          },
        });
        if (!res.ok) {
          onNotify(res.error, 'error');
          return;
        }
        onNotify(`Đã thêm phòng mặc định "${res.room.name}" lên sảnh!`);
      }
      resetForm();
      await reloadRooms();
    } finally {
      setSavingCode(null);
    }
  };

  const handleToggleActive = async (room: FocusRoomRecord) => {
    setSavingCode(room.code);
    try {
      const res = await updateFocusRoom(room.code, { isActive: !room.isActive });
      if (!res.ok) {
        onNotify(res.error, 'error');
        return;
      }
      onNotify(
        !room.isActive
          ? `Đã bật hiển thị phòng "${room.name}" trên sảnh.`
          : `Đã tạm ẩn phòng "${room.name}" khỏi sảnh.`
      );
      await reloadRooms();
    } finally {
      setSavingCode(null);
    }
  };

  const handleDelete = async (room: FocusRoomRecord) => {
    setSavingCode(room.code);
    try {
      const res = await deleteFocusRoom(room.code);
      if (!res.ok) {
        onNotify(res.error, 'error');
        return;
      }
      onNotify(`Đã xóa phòng "${room.name}".`);
      if (editingCode === room.code) resetForm();
      await reloadRooms();
    } finally {
      setSavingCode(null);
    }
  };

  return (
    <section
      data-testid="admin-focus-rooms-section"
      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Radio className="w-4 h-4 text-emerald-500" />
            Quản lý Phòng học mặc định (Admin · {officialRooms.length} phòng)
          </h2>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            Thêm, sửa concept/nhịp học hoặc bật-tắt các phòng chính thức hiển thị ở sảnh Phòng học 24/7.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void reloadRooms()}
          className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          Tải lại
        </button>
      </div>

      {/* Add / Edit Official Room Form */}
      <form
        onSubmit={handleSaveOfficial}
        className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Tên phòng mặc định (VD: Lofi Đà Lạt Sương Sớm)"
            className="sm:col-span-4 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          />
          <select
            value={formVibe}
            onChange={(e) => setFormVibe(e.target.value as StudyRoomThemeId)}
            className="sm:col-span-3 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          >
            {STUDY_ROOM_VIBE_LIST.map((v) => (
              <option key={v.id} value={v.id}>
                {v.emoji} {v.label} ({v.conceptTag})
              </option>
            ))}
          </select>
          <input
            type="number"
            min={5}
            max={180}
            value={formFocus}
            onChange={(e) => setFormFocus(Number(e.target.value) || 50)}
            title="Phút học"
            className="sm:col-span-1 px-2 py-2 rounded-lg text-xs text-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          />
          <input
            type="number"
            min={1}
            max={60}
            value={formBreak}
            onChange={(e) => setFormBreak(Number(e.target.value) || 10)}
            title="Phút nghỉ"
            className="sm:col-span-1 px-2 py-2 rounded-lg text-xs text-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
          />
          <div className="sm:col-span-3 flex items-center gap-1.5">
            <button
              type="submit"
              disabled={savingCode !== null}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
            >
              {savingCode ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : editingCode ? (
                <Save className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>{editingCode ? 'Lưu sửa' : 'Thêm phòng'}</span>
            </button>
            {editingCode && (
              <button
                type="button"
                onClick={resetForm}
                className="px-2.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700"
              >
                Hủy
              </button>
            )}
          </div>
        </div>
        <input
          type="text"
          value={formTagline}
          onChange={(e) => setFormTagline(e.target.value)}
          placeholder="Mô tả ngắn hiển thị trên thẻ phòng..."
          className="w-full px-3 py-1.5 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
        />
      </form>

      {/* Official Rooms List */}
      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-zinc-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang tải danh sách phòng...</span>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800 rounded-xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
          {officialRooms.map((r) => {
            const vibe = getStudyRoomVibe(r.vibeId);
            return (
              <div
                key={r.code}
                className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs bg-white/60 dark:bg-zinc-900/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {vibe.emoji} {r.name}
                    </span>
                    <code className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                      {r.code}
                    </code>
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {r.focusMinutes}/{r.breakMinutes}p
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        r.isActive
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {r.isActive ? 'Đang bật' : 'Đang ẩn'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {r.tagline}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(r)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    disabled={savingCode === r.code}
                    onClick={() => void handleToggleActive(r)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 ${
                      r.isActive
                        ? 'border-amber-300 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                        : 'border-emerald-300 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{r.isActive ? 'Tắt' : 'Bật'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingCode === r.code}
                    onClick={() => void handleDelete(r)}
                    title="Xóa phòng"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
