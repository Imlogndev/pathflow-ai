import React, { useEffect, useState } from 'react';
import { BlockCategory, Priority, TimelineBlock } from '../types';
import {
  createId,
  formatMinutesToTime,
  parseTimeToMinutes,
} from '../utils/date';
import { CATEGORY_STYLES } from '../utils/styles';
import { buildGoogleCalendarEventUrl } from '../utils/digestFormatter';
import { Modal } from './Modal';

export interface BlockModalDraft {
  id?: string;
  date: string;
  title: string;
  description?: string;
  startMinute: number;
  durationMinutes: number;
  category: BlockCategory;
  priority: Priority;
  completed?: boolean;
  linkedRoadmapId?: string;
  linkedMilestoneId?: string;
  linkedLessonId?: string;
}

interface BlockModalProps {
  open: boolean;
  draft: BlockModalDraft | null;
  onClose: () => void;
  onSave: (block: TimelineBlock, isNew: boolean) => void;
  onDelete?: (blockId: string) => void;
}

const CATEGORIES: BlockCategory[] = [
  'school',
  'study',
  'deep-focus',
  'review',
  'work',
  'event',
  'social',
  'personal',
  'break',
];

const QUICK_DURATIONS = [30, 45, 60, 90, 120];

export const BlockModal: React.FC<BlockModalProps> = ({
  open,
  draft,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [duration, setDuration] = useState(60);
  const [category, setCategory] = useState<BlockCategory>('work');
  const [priority, setPriority] = useState<Priority>('medium');

  useEffect(() => {
    if (!draft) return;
    setTitle(draft.title);
    setDescription(draft.description ?? '');
    setDate(draft.date);
    setStartTime(formatMinutesToTime(draft.startMinute));
    setDuration(draft.durationMinutes);
    setCategory(draft.category);
    setPriority(draft.priority);
  }, [draft]);

  if (!draft) return null;
  const isEditing = Boolean(draft.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const startMinute = parseTimeToMinutes(startTime);
    const clampedDuration = Math.max(15, Math.min(480, Number(duration) || 60));

    const saved: TimelineBlock = {
      id: draft.id ?? createId('tb'),
      date,
      title: title.trim(),
      description: description.trim() || undefined,
      startMinute,
      durationMinutes: clampedDuration,
      category,
      priority,
      completed: draft.completed ?? false,
      linkedRoadmapId: draft.linkedRoadmapId,
      linkedMilestoneId: draft.linkedMilestoneId,
      linkedLessonId: draft.linkedLessonId,
    };
    onSave(saved, !isEditing);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={isEditing ? 'Chỉnh sửa khung giờ' : 'Thêm khung giờ vào Timeline'}
      subtitle={
        draft.linkedLessonId
          ? 'Khung giờ này được liên kết với bài học trong Lộ trình học.'
          : 'Phân bổ thời gian cụ thể để dễ tập trung và hoàn thành đúng tiến độ.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Nội dung công việc / bài học *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Học React Hooks & làm bài tập thực hành"
            className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Ngày
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Bắt đầu
            </label>
            <input
              type="time"
              required
              step={900}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Thời lượng (phút)
            </label>
            <input
              type="number"
              min={15}
              max={480}
              step={15}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
        </div>

        {/* Quick duration presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-400 mr-1">Nhanh:</span>
          {QUICK_DURATIONS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => setDuration(mins)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                duration === mins
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {mins}p
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Phân loại
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as BlockCategory)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_STYLES[cat].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Độ ưu tiên
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="high">Cao</option>
              <option value="medium">Trung bình</option>
              <option value="low">Thấp</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Ghi chú
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mục tiêu cụ thể trong khung giờ này..."
            className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-1.5">
            {isEditing && onDelete && draft.id && (
              <button
                type="button"
                onClick={() => {
                  onDelete(draft.id!);
                  onClose();
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
              >
                Xoá khung giờ
              </button>
            )}
            {title.trim() && (
              <a
                href={buildGoogleCalendarEventUrl({
                  id: draft.id || 'tmp',
                  date,
                  title: title.trim(),
                  description: description.trim() || undefined,
                  startMinute: parseTimeToMinutes(startTime),
                  durationMinutes: duration,
                  category,
                  priority,
                  completed: Boolean(draft.completed),
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-2 rounded-lg text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
              >
                + Google Calendar ↗
              </a>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              {isEditing ? 'Lưu thay đổi' : 'Thêm vào Timeline'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
