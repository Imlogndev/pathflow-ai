import React, { useEffect, useState } from 'react';
import { Check, Lock, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CompanionPetSettings, PetQuoteSourceMode, PetVoiceTone } from '../types';
import { ISLAND_PETS_CATALOG, IslandPetId } from '../utils/focusGarden';
import {
  MAX_CUSTOM_NAME_LENGTH,
  MAX_CUSTOM_QUOTE_LENGTH,
  MAX_CUSTOM_QUOTES,
  PET_TONE_LABELS,
  getDefaultPetName,
  normalizeCustomPetName,
  normalizeCustomQuoteText,
} from '../data/petQuotes';
import { createId } from '../utils/date';
import { IslandPetAvatar } from './IslandPetAvatar';

interface PetCompanionModalProps {
  open: boolean;
  onClose: () => void;
  settings: CompanionPetSettings;
  unlockedPets: IslandPetId[];
  currentQuoteText: string;
  onChange: (next: CompanionPetSettings) => void;
  onOpenGarden?: () => void;
}

export const PetCompanionModal: React.FC<PetCompanionModalProps> = ({
  open,
  onClose,
  settings,
  unlockedPets,
  currentQuoteText,
  onChange,
  onOpenGarden,
}) => {
  const [nameInput, setNameInput] = useState(settings.customName);
  const [newQuote, setNewQuote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const update = (patch: Partial<CompanionPetSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const handleSelectPet = (petId: IslandPetId) => {
    const isUnlocked = unlockedPets.includes(petId);
    if (!isUnlocked) return;
    // Keep user's custom name if they renamed it; otherwise switch to the new pet's default name
    const wasDefaultName = ISLAND_PETS_CATALOG.some(
      (p) => getDefaultPetName(p.id) === settings.customName || p.label === settings.customName
    );
    const nextName = wasDefaultName ? getDefaultPetName(petId) : settings.customName;
    setNameInput(nextName);
    update({ petId, customName: nextName });
  };

  const handleNameChange = (val: string) => {
    const sliced = val.slice(0, MAX_CUSTOM_NAME_LENGTH);
    setNameInput(sliced);
    update({ customName: normalizeCustomPetName(sliced, settings.petId) });
  };

  const handleAddQuote = () => {
    const cleaned = normalizeCustomQuoteText(newQuote);
    if (!cleaned || settings.customQuotes.length >= MAX_CUSTOM_QUOTES) return;
    const nextQuotes = [{ id: createId('pq'), text: cleaned }, ...settings.customQuotes];
    update({ customQuotes: nextQuotes });
    setNewQuote('');
  };

  const handleSaveEdit = (id: string) => {
    const cleaned = normalizeCustomQuoteText(editingText);
    if (!cleaned) return;
    update({
      customQuotes: settings.customQuotes.map((q) => (q.id === id ? { ...q, text: cleaned } : q)),
    });
    setEditingId(null);
    setEditingText('');
  };

  const handleDeleteQuote = (id: string) => {
    update({
      customQuotes: settings.customQuotes.filter((q) => q.id !== id),
    });
    if (editingId === id) {
      setEditingId(null);
      setEditingText('');
    }
  };

  return (
    <div
      className="pf-backdrop-fade fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tùy chỉnh thú đồng hành"
      data-testid="pet-companion-modal"
    >
      <div
        className="pf-modal-enter pf-modal-panel w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center shrink-0">
              <IslandPetAvatar petId={settings.petId} size={36} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-50 truncate">
                Thú đồng hành · {settings.customName}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Dùng chung với Đảo Cây · đồng bộ Cloud &amp; sao lưu
              </p>
            </div>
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

        {/* Live Preview Bubble */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/60 p-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>Lời nhắn hôm nay</span>
            <span>{settings.showBubble ? 'Đang bật bong bóng' : 'Đã tắt bong bóng'}</span>
          </div>
          <p
            data-testid="pet-modal-preview-quote"
            className="text-xs sm:text-sm font-medium text-zinc-800 dark:text-zinc-100 leading-snug"
          >
            {settings.customName}: &ldquo;{currentQuoteText}&rdquo;
          </p>
        </div>

        {/* 1. Choose Pet (Shared with Island) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Chọn thú đang nuôi
            </span>
            {onOpenGarden && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGarden();
                }}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Mở khóa thêm ở Đảo Cây →
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ISLAND_PETS_CATALOG.map((pet) => {
              const unlocked = unlockedPets.includes(pet.id);
              const active = settings.petId === pet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  data-testid={`pet-choice-${pet.id}`}
                  disabled={!unlocked}
                  onClick={() => handleSelectPet(pet.id)}
                  className={`relative rounded-xl border p-2.5 flex flex-col items-center gap-1 text-center transition-[transform,opacity,background-color,border-color] min-h-[76px] ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40'
                      : unlocked
                      ? 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
                      : 'border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/80 dark:bg-zinc-950/50 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <IslandPetAvatar petId={pet.id} size={32} animate={active} />
                  <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100 leading-tight">
                    {pet.label}
                  </span>
                  {!unlocked && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      <Lock className="w-2.5 h-2.5" />
                      {pet.unlockCost}đ
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Name & Bubble Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 mb-1">
              Tên thú ({nameInput.length}/{MAX_CUSTOM_NAME_LENGTH})
            </label>
            <input
              type="text"
              data-testid="pet-name-input"
              maxLength={MAX_CUSTOM_NAME_LENGTH}
              value={nameInput}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={getDefaultPetName(settings.petId)}
              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs sm:text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>
          <div className="flex items-end">
            <div className="w-full px-3 py-2 min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-950/60 flex items-center justify-between gap-2">
              <label
                htmlFor="pet-toggle-bubble-btn"
                className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer"
              >
                Hiện bong bóng thoại
              </label>
              <button
                id="pet-toggle-bubble-btn"
                type="button"
                role="switch"
                aria-checked={settings.showBubble}
                data-testid="pet-toggle-bubble-btn"
                onClick={() => update({ showBubble: !settings.showBubble })}
                className={`pf-glass-switch relative inline-flex h-6 w-11 shrink-0 items-center rounded-full ${
                  settings.showBubble ? 'bg-emerald-600' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`pf-switch-thumb inline-block h-4 w-4 transform rounded-full ${
                    settings.showBubble ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 3. Voice Tone */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
            Giọng nói mỗi ngày
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(['gentle', 'funny', 'firm'] as PetVoiceTone[]).map((tone) => {
              const active = settings.tone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  data-testid={`pet-tone-${tone}`}
                  onClick={() => update({ tone })}
                  className={`px-2 py-2 min-h-[44px] sm:min-h-0 rounded-xl border text-center transition-[transform,opacity,background-color,border-color] ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white font-bold shadow-2xs'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <div className="text-[11px] leading-tight">{PET_TONE_LABELS[tone].label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Quote Source Mode */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
            Nguồn câu động lực
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'mixed', label: 'Trộn (câu sẵn + câu của tôi)' },
                { id: 'custom_only', label: 'Chỉ dùng câu của tôi' },
              ] as { id: PetQuoteSourceMode; label: string }[]
            ).map((opt) => {
              const active = settings.sourceMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`pet-source-${opt.id}`}
                  onClick={() => update({ sourceMode: opt.id })}
                  className={`px-3 py-2 min-h-[44px] sm:min-h-0 rounded-xl border text-[11px] font-semibold transition-[transform,opacity,background-color,border-color] ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {settings.sourceMode === 'custom_only' && settings.customQuotes.length === 0 && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">
              Bạn chưa thêm câu nào — hiện tạm dùng câu sẵn cho tới khi bạn thêm ít nhất 1 câu bên dưới.
            </p>
          )}
        </div>

        {/* 5. Custom Quotes Manager */}
        <div className="space-y-2 pt-1 border-t border-zinc-200/80 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Câu tự viết của bạn ({settings.customQuotes.length}/{MAX_CUSTOM_QUOTES})
            </span>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
              {newQuote.length}/{MAX_CUSTOM_QUOTE_LENGTH} ký tự
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              data-testid="pet-custom-quote-input"
              maxLength={MAX_CUSTOM_QUOTE_LENGTH}
              value={newQuote}
              onChange={(e) => setNewQuote(e.target.value.slice(0, MAX_CUSTOM_QUOTE_LENGTH))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddQuote();
                }
              }}
              placeholder="Viết 1 câu nhắc nhẹ nhàng cho bản thân (tối đa 100 ký tự)..."
              className="flex-1 min-w-0 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            <button
              type="button"
              data-testid="pet-add-quote-btn"
              disabled={!normalizeCustomQuoteText(newQuote) || settings.customQuotes.length >= MAX_CUSTOM_QUOTES}
              onClick={handleAddQuote}
              className="shrink-0 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm</span>
            </button>
          </div>

          {settings.customQuotes.length > 0 && (
            <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
              {settings.customQuotes.map((q) => {
                const isEditing = editingId === q.id;
                return (
                  <li
                    key={q.id}
                    className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-2.5 py-2 flex items-center gap-2 text-xs"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          data-testid="pet-edit-quote-input"
                          maxLength={MAX_CUSTOM_QUOTE_LENGTH}
                          value={editingText}
                          onChange={(e) =>
                            setEditingText(e.target.value.slice(0, MAX_CUSTOM_QUOTE_LENGTH))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit(q.id);
                            }
                          }}
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-indigo-400 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100"
                        />
                        <button
                          type="button"
                          data-testid="pet-save-edit-quote-btn"
                          onClick={() => handleSaveEdit(q.id)}
                          aria-label="Lưu câu"
                          className="p-1.5 min-w-[36px] min-h-[36px] rounded-lg bg-emerald-600 text-white flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 min-w-0 text-zinc-800 dark:text-zinc-200 break-words">
                          {q.text}
                        </span>
                        <button
                          type="button"
                          data-testid={`pet-edit-quote-${q.id}`}
                          onClick={() => {
                            setEditingId(q.id);
                            setEditingText(q.text);
                          }}
                          aria-label="Sửa câu"
                          className="p-1.5 min-w-[36px] min-h-[36px] rounded-lg text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 flex items-center justify-center"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`pet-delete-quote-${q.id}`}
                          onClick={() => handleDeleteQuote(q.id)}
                          aria-label="Xóa câu"
                          className="p-1.5 min-w-[36px] min-h-[36px] rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
