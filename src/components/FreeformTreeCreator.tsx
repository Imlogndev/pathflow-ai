import React, { useState } from 'react';
import {
  Crown,
  Dices,
  Lock,
  Palette,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addFreeformSticker,
  clearFreeformStickers,
  createRandomFreeformDesign,
  FREEFORM_CANOPY_OPTIONS,
  FREEFORM_CREATOR_COST,
  FREEFORM_STICKER_OPTIONS,
  FREEFORM_TRUNK_OPTIONS,
  FreeformStickerKind,
  FreeformTreeDesign,
  sanitizeFreeformDesign,
  undoFreeformSticker,
} from '../utils/freeformTree';
import {
  CustomParticleMode,
  CustomTreeBaseId,
  CustomTreeConfig,
  CustomTreeSkyId,
  CustomTreeTopperId,
  TREE_BASE_LIST,
  TREE_SKY_META,
  TREE_TOPPER_LIST,
} from '../utils/treeCustomizer';
import { FreeformTreeSvg } from './FreeformTreeSvg';

interface FreeformTreeCreatorProps {
  config: CustomTreeConfig;
  unlocked: boolean;
  availablePoints: number;
  dockExpanded: boolean;
  onUpdateConfig: (patch: Partial<CustomTreeConfig>) => void;
  onUnlockWithPoints: () => void;
  onOpenUpgrade?: () => void;
  onLaunchFocus: () => void;
}

export const FreeformTreeCreator: React.FC<FreeformTreeCreatorProps> = ({
  config,
  unlocked,
  availablePoints,
  dockExpanded,
  onUpdateConfig,
  onUnlockWithPoints,
  onOpenUpgrade,
  onLaunchFocus,
}) => {
  const [subTab, setSubTab] = useState<'structure' | 'colors' | 'stickers'>('structure');
  const [activeSticker, setActiveSticker] = useState<FreeformStickerKind>('lantern');
  const [stickerScale, setStickerScale] = useState<number>(1);

  const design = sanitizeFreeformDesign(config.freeform);
  const skyMeta = TREE_SKY_META[config.skyId] ?? TREE_SKY_META['starry-night'];
  const affordable = availablePoints >= FREEFORM_CREATOR_COST;

  const updateDesign = (patch: Partial<FreeformTreeDesign>) => {
    onUpdateConfig({
      mode: 'freeform',
      freeform: { ...design, ...patch },
    });
  };

  const handleCanvasPlace = (x: number, y: number) => {
    if (!unlocked) return;
    const next = addFreeformSticker(design, activeSticker, x, y, stickerScale);
    onUpdateConfig({ mode: 'freeform', freeform: next });
  };

  const handleRandomize = () => {
    if (!unlocked) return;
    const next = createRandomFreeformDesign();
    onUpdateConfig({
      mode: 'freeform',
      freeform: next,
      treeName: config.treeName.trim() || 'Cây Độc Bản Của Tôi',
    });
  };

  const controlsPanel = (
    <>
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/5 border border-white/10 shrink-0">
        {(
          [
            { id: 'structure', label: 'Cấu trúc' },
            { id: 'colors', label: 'Màu sắc' },
            { id: 'stickers', label: 'Sticker ✨' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
              subTab === t.id
                ? 'bg-amber-300 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'structure' && (
        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Tên cây độc bản
            </label>
            <input
              type="text"
              value={config.treeName}
              onChange={(e) => onUpdateConfig({ mode: 'freeform', treeName: e.target.value })}
              placeholder="VD: Bonsai Đèn Lồng Đêm..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-300"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Dáng thân cây
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {FREEFORM_TRUNK_OPTIONS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => updateDesign({ trunkStyle: tr.id })}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-[transform,opacity,background-color,border-color] ${
                    design.trunkStyle === tr.id
                      ? 'border-amber-300 bg-amber-300/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{tr.emoji}</span>
                  <span className="truncate">{tr.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Kiểu tán lá
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {FREEFORM_CANOPY_OPTIONS.map((cn) => (
                <button
                  key={cn.id}
                  type="button"
                  onClick={() => updateDesign({ canopyStyle: cn.id })}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 transition-[transform,opacity,background-color,border-color] ${
                    design.canopyStyle === cn.id
                      ? 'border-amber-300 bg-amber-300/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{cn.emoji}</span>
                  <span className="truncate">{cn.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-white/10">
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                <span>Số tầng tán</span>
                <span className="tabular-nums font-bold">{design.layers} tầng</span>
              </div>
              <input
                type="range"
                min={2}
                max={5}
                step={1}
                value={design.layers}
                onChange={(e) => updateDesign({ layers: Number(e.target.value) as 2 | 3 | 4 | 5 })}
                style={
                  {
                    '--pf-slider-pct': `${Math.round(((design.layers - 2) / 3) * 100)}%`,
                    '--pf-slider-fill': '#fcd34d',
                  } as React.CSSProperties
                }
                className="pf-glass-slider w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                <span>Độ xòe tán</span>
                <span className="tabular-nums">{design.canopyWidth}%</span>
              </div>
              <input
                type="range"
                min={65}
                max={135}
                value={design.canopyWidth}
                onChange={(e) => updateDesign({ canopyWidth: Number(e.target.value) })}
                style={
                  {
                    '--pf-slider-pct': `${Math.round(((design.canopyWidth - 65) / 70) * 100)}%`,
                    '--pf-slider-fill': '#fcd34d',
                  } as React.CSSProperties
                }
                className="pf-glass-slider w-full"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-1">
                <span>Chiều cao thân</span>
                <span className="tabular-nums">{design.trunkHeight}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={130}
                value={design.trunkHeight}
                onChange={(e) => updateDesign({ trunkHeight: Number(e.target.value) })}
                style={
                  {
                    '--pf-slider-pct': `${Math.round(((design.trunkHeight - 70) / 60) * 100)}%`,
                    '--pf-slider-fill': '#fcd34d',
                  } as React.CSSProperties
                }
                className="pf-glass-slider w-full"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Đỉnh cây &amp; Chậu / Đế
            </p>
            <div className="grid grid-cols-5 gap-1">
              {TREE_TOPPER_LIST.map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  title={tp.label}
                  onClick={() => onUpdateConfig({ mode: 'freeform', topperId: tp.id as CustomTreeTopperId })}
                  className={`h-8 rounded-lg border text-sm flex items-center justify-center ${
                    (config.topperId ?? 'star') === tp.id
                      ? 'border-amber-300 bg-amber-300/20'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {tp.emoji}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {TREE_BASE_LIST.map((bs) => (
                <button
                  key={bs.id}
                  type="button"
                  onClick={() => onUpdateConfig({ mode: 'freeform', baseId: bs.id as CustomTreeBaseId })}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1 ${
                    (config.baseId ?? 'wood') === bs.id
                      ? 'border-amber-300 bg-amber-300/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span>{bs.emoji}</span>
                  <span className="truncate">{bs.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'colors' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Palette className="w-3 h-3 text-pink-300" />
              Phối màu toàn phần
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'Màu thân', key: 'trunkColor' as const, val: design.trunkColor },
                { label: 'Tán chính', key: 'canopyPrimary' as const, val: design.canopyPrimary },
                { label: 'Tán phụ', key: 'canopySecondary' as const, val: design.canopySecondary },
                { label: 'Ánh sáng glow', key: 'glowColor' as const, val: design.glowColor },
              ].map((cp) => (
                <label
                  key={cp.key}
                  className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer"
                >
                  <span className="text-[10px] text-slate-200 truncate">{cp.label}</span>
                  <input
                    type="color"
                    value={cp.val}
                    onChange={(e) => updateDesign({ [cp.key]: e.target.value })}
                    className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Bầu trời nền
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(TREE_SKY_META) as CustomTreeSkyId[]).map((skyId) => (
                <button
                  key={skyId}
                  type="button"
                  onClick={() => onUpdateConfig({ mode: 'freeform', skyId })}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border flex items-center gap-1.5 ${
                    config.skyId === skyId
                      ? 'border-amber-300 bg-amber-300/20 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                    style={{ backgroundColor: TREE_SKY_META[skyId].swatch }}
                  />
                  <span className="truncate">{TREE_SKY_META[skyId].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Hiệu ứng hạt
            </p>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  { id: 'snow', label: '❄️ Tuyết' },
                  { id: 'fireflies', label: '✨ Đom đóm' },
                  { id: 'petals', label: '🌸 Hoa rơi' },
                  { id: 'none', label: 'Tắt hạt' },
                ] as { id: CustomParticleMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateConfig({ mode: 'freeform', particleMode: m.id })}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border ${
                    config.particleMode === m.id
                      ? 'border-amber-300 bg-amber-300/20 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'stickers' && (
        <div className="space-y-3">
          <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-300/25 text-[11px] text-amber-100 leading-snug">
            Chọn phụ kiện bên dưới rồi <strong>chạm/click trực tiếp lên bất kỳ vị trí nào trên cây</strong> để gắn!
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {FREEFORM_STICKER_OPTIONS.map((st) => (
              <button
                key={st.kind}
                type="button"
                onClick={() => setActiveSticker(st.kind)}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] ${
                  activeSticker === st.kind
                    ? 'border-amber-300 bg-amber-300/25 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span>{st.emoji}</span>
                <span className="truncate">{st.label}</span>
              </button>
            ))}
          </div>

          <div>
            <div className="flex justify-between text-[10px] text-slate-300 mb-1">
              <span>Kích thước sticker</span>
              <span className="tabular-nums">{Math.round(stickerScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.5}
              step={0.1}
              value={stickerScale}
              onChange={(e) => setStickerScale(Number(e.target.value))}
              style={
                {
                  '--pf-slider-pct': `${Math.round(((stickerScale - 0.7) / 0.8) * 100)}%`,
                  '--pf-slider-fill': '#fcd34d',
                } as React.CSSProperties
              }
              className="pf-glass-slider w-full"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
            <span className="text-[10px] text-slate-400">
              Đã gắn: <strong className="text-amber-200">{design.stickers.length}/24</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateConfig({ mode: 'freeform', freeform: undoFreeformSticker(design) })}
                disabled={design.stickers.length === 0}
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-40 text-[10px] font-semibold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                Hoàn tác
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ mode: 'freeform', freeform: clearFreeformStickers(design) })}
                disabled={design.stickers.length === 0}
                className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-40 text-rose-200 text-[10px] font-semibold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Xóa hết
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="space-y-4">
      <div
        className="relative rounded-2xl border border-white/10 overflow-hidden min-h-[430px] sm:min-h-[470px] flex items-center justify-center"
        style={{ background: skyMeta.gradient }}
      >
        {/* Top Action Strip */}
        <div className="absolute top-3.5 left-4 right-4 lg:right-72 z-20 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleRandomize}
            disabled={!unlocked}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-white/12 hover:bg-white/20 border border-white/20 text-amber-100 backdrop-blur-md inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] disabled:opacity-50"
          >
            <Dices className="w-3.5 h-3.5 text-amber-300" />
            <span>Gieo ngẫu nhiên</span>
          </button>

          {unlocked && (
            <button
              type="button"
              onClick={onLaunchFocus}
              className="px-4 py-1.5 rounded-full text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/30 inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color]"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Học Focus với cây này →</span>
            </button>
          )}
        </div>

        {/* Center Interactive SVG Canvas */}
        <div className="relative z-10 w-full max-w-2xl lg:mr-64 px-4 pt-14 pb-6 flex flex-col items-center justify-center">
          <FreeformTreeSvg
            design={design}
            topperId={config.topperId}
            baseId={config.baseId}
            glowIntensity={config.glowIntensity}
            interactive={unlocked}
            onCanvasPlace={handleCanvasPlace}
            className="w-60 h-68 sm:w-72 sm:h-80 drop-shadow-[0_18px_36px_rgba(0,0,0,0.5)]"
          />
          <p className="mt-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/50 border border-white/15 text-amber-100 backdrop-blur-sm text-center">
            {unlocked
              ? `✨ Chạm lên cây để gắn ${FREEFORM_STICKER_OPTIONS.find((s) => s.kind === activeSticker)?.emoji ?? '🏮'} · ${config.treeName || 'Cây Độc Bản'}`
              : '✨ Xem trước Xưởng Sáng Tạo Cây Độc Bản (Free-Form)'}
          </p>
        </div>

        {/* Desktop Right Workshop */}
        {unlocked && dockExpanded && (
          <aside className="hidden lg:flex flex-col gap-3 absolute right-4 top-4 bottom-4 z-20 w-64 p-3.5 rounded-2xl bg-[#0d1424]/95 border border-white/15 backdrop-blur-md shadow-2xl text-white overflow-y-auto">
            {controlsPanel}
          </aside>
        )}

        {/* Glassmorphism Lock Overlay when user hasn't unlocked Free-Form yet */}
        {!unlocked && (
          <div className="absolute inset-0 z-30 bg-slate-950/55 backdrop-blur-[5px] flex items-center justify-center p-4">
            <div className="max-w-md w-full rounded-3xl border border-amber-300/30 bg-[#10182b]/90 p-5 sm:p-6 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/30 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6 text-amber-300" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-extrabold text-white">
                  Mở khóa Sáng tạo Cây Độc Bản
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Tự ghép dáng thân (Bonsai, Pha lê, Thân đôi), chỉnh số tầng tán, phối màu tự do và{' '}
                  <strong className="text-amber-200">chạm gắn trực tiếp 8 loại sticker phát sáng</strong> lên cây riêng của bạn!
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-amber-200 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Bạn đang có: {availablePoints} điểm thưởng</span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onUnlockWithPoints}
                  disabled={!affordable}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold bg-amber-300 hover:bg-amber-200 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {affordable
                      ? `Mở khóa ngay (-${FREEFORM_CREATOR_COST} điểm)`
                      : `Cần thêm ${FREEFORM_CREATOR_COST - availablePoints} điểm`}
                  </span>
                </button>
                {onOpenUpgrade && (
                  <button
                    type="button"
                    onClick={onOpenUpgrade}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-100 inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                    <span>Mở tự động với Pro</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile/Tablet Full Free-Form Controls */}
      {unlocked && dockExpanded && (
        <div className="lg:hidden p-4 rounded-2xl bg-[#0d1424]/95 border border-white/15 text-white flex flex-col gap-3">
          {controlsPanel}
        </div>
      )}
    </div>
  );
};
