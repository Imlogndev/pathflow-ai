import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Palette,
  Plus,
  Check,
  Trash2,
  Share2,
  Download,
  Sparkles,
  Sun,
  Moon,
  Pin,
  PinOff,
  Wand2,
  ImagePlus,
  Loader2,
} from 'lucide-react';
import {
  loadCustomWallpaperDataUrl,
  processWallpaperFileToDataUrl,
  saveCustomWallpaperDataUrl,
} from '../utils/wallpaperUpload';
import {
  AppThemeDefinition,
  autoPinMostFrequentThemes,
  BUILT_IN_THEMES,
  decodeThemeShareCode,
  deleteCustomTheme,
  encodeThemeShareCode,
  ensureReadableThemeColors,
  getReadableAccentTextColor,
  getThemePatternStyle,
  loadCustomThemes,
  loadPinnedThemeIds,
  loadThemeUsageCounts,
  saveCustomTheme,
  ThemeCardStyleId,
  ThemeCategory,
  ThemeFontStyleId,
  ThemeIconShapeId,
  ThemeMascotId,
  ThemePatternId,
  togglePinThemeId,
} from '../utils/themeEngine';
import { MascotAvatarSvg } from './ThemeMascot';
import { Modal } from './Modal';
import type { AmbientOverlayMode, ThemeTransitionOrigin } from '../utils/motionEffects';
import {
  applyLiquidGlassToDocument,
  computeLiquidGlassVars,
  DEFAULT_LIQUID_GLASS_SETTINGS,
  LiquidGlassMode,
  LiquidGlassSettings,
} from '../utils/liquidGlass';

interface ThemeStudioModalProps {
  open: boolean;
  onClose: () => void;
  activeThemeId: string;
  onSelectTheme: (theme: AppThemeDefinition, origin?: ThemeTransitionOrigin) => void;
  ambientOverlayMode?: AmbientOverlayMode;
  onChangeAmbientOverlayMode?: (mode: AmbientOverlayMode) => void;
  liquidGlassSettings?: LiquidGlassSettings;
  onChangeLiquidGlassSettings?: (next: LiquidGlassSettings) => void;
  onPinnedThemesChanged?: (pinnedIds: string[]) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const EMOJI_CHOICES = ['🎨', '🧋', '🍑', '🦋', '🌸', '🎧', '📜', '🌊', '🌙', '🌿'];

const CATEGORY_TABS: { id: 'all' | ThemeCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'pastel', label: 'Pastel & Dễ thương' },
  { id: 'anime-lofi', label: 'Anime & Lo-Fi' },
  { id: 'vintage-minimal', label: 'Vintage & Tối giản' },
  { id: 'dark-cyber', label: 'Đêm & Cyber' },
  { id: 'custom', label: 'Của tôi' },
];

const QUICK_CUSTOM_RECIPES: {
  label: string;
  emoji: string;
  isDark: boolean;
  pattern: ThemePatternId;
  cardStyle: ThemeCardStyleId;
  iconShape: ThemeIconShapeId;
  fontStyle: ThemeFontStyleId;
  mascot: ThemeMascotId;
  bg: string;
  sidebar: string;
  card: string;
  border: string;
  accent: string;
  accentSoft: string;
}[] = [
  {
    label: 'Trà Sữa Kem',
    emoji: '🧋',
    isDark: false,
    pattern: 'dots',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'peach-bear',
    bg: '#F8F1E7',
    sidebar: '#F2E7D8',
    card: '#FFFDF9',
    border: '#E4D4BE',
    accent: '#B57B50',
    accentSoft: '#F6E8D7',
  },
  {
    label: 'Anime Hoàng Hôn',
    emoji: '🌆',
    isDark: false,
    pattern: 'aurora',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'mochi-cat',
    bg: '#FFF1F2',
    sidebar: '#FFE4E6',
    card: '#FFFDFE',
    border: '#FECDD3',
    accent: '#E11D48',
    accentSoft: '#FFE4E6',
  },
  {
    label: 'Vintage Báo Cũ',
    emoji: '📰',
    isDark: false,
    pattern: 'grid',
    cardStyle: 'clean',
    iconShape: 'sharp',
    fontStyle: 'serif',
    mascot: 'none',
    bg: '#F4EDE0',
    sidebar: '#E9DFCC',
    card: '#FCF8F0',
    border: '#D5C7AE',
    accent: '#7C4D25',
    accentSoft: '#EFE3CD',
  },
  {
    label: 'Đêm Xanh Biển',
    emoji: '🌊',
    isDark: true,
    pattern: 'aurora',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'lofi-owl',
    bg: '#08131E',
    sidebar: '#0D1C2C',
    card: '#112438',
    border: '#1E3A56',
    accent: '#38BDF8',
    accentSoft: '#0C4A6E',
  },
];

export const ThemeStudioModal: React.FC<ThemeStudioModalProps> = ({
  open,
  onClose,
  activeThemeId,
  onSelectTheme,
  ambientOverlayMode = 'none',
  onChangeAmbientOverlayMode,
  liquidGlassSettings = DEFAULT_LIQUID_GLASS_SETTINGS,
  onChangeLiquidGlassSettings,
  onPinnedThemesChanged,
  onNotify,
}) => {
  const [tab, setTab] = useState<'gallery' | 'builder'>('gallery');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ThemeCategory>('all');
  const [customThemes, setCustomThemes] = useState<AppThemeDefinition[]>(() => loadCustomThemes());
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedThemeIds());
  const [customWallpaper, setCustomWallpaper] = useState<string | null>(() =>
    loadCustomWallpaperDataUrl()
  );
  const [wallpaperUploading, setWallpaperUploading] = useState(false);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>(() =>
    loadThemeUsageCounts()
  );
  const [pinOnSave, setPinOnSave] = useState(true);
  const [importCode, setImportCode] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draftGlass, setDraftGlass] = useState<LiquidGlassSettings>(liquidGlassSettings);

  useEffect(() => {
    setDraftGlass(liquidGlassSettings);
  }, [liquidGlassSettings.mode, liquidGlassSettings.transparency]);

  // Builder state with mode-preserving Light/Dark surface drafts
  interface SurfaceDraft {
    bg: string;
    sidebar: string;
    card: string;
    border: string;
    accentSoft: string;
    text: string;
    muted: string;
    cardStyle: ThemeCardStyleId;
  }

  const lightDraftRef = useRef<SurfaceDraft>({
    bg: '#F8F1E7',
    sidebar: '#F2E7D8',
    card: '#FFFDF9',
    border: '#E4D4BE',
    accentSoft: '#F6E8D7',
    text: '#241E18',
    muted: '#65594C',
    cardStyle: 'washi',
  });
  const darkDraftRef = useRef<SurfaceDraft>({
    bg: '#0E121B',
    sidebar: '#141926',
    card: '#1A2133',
    border: '#2A3550',
    accentSoft: '#1E293B',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    cardStyle: 'glass',
  });

  const [name, setName] = useState('Trà Sữa Học Bài');
  const [emoji, setEmoji] = useState('🧋');
  const [isDark, setIsDark] = useState(false);
  const [pattern, setPattern] = useState<ThemePatternId>('dots');
  const [cardStyle, setCardStyle] = useState<ThemeCardStyleId>('washi');
  const [iconShape, setIconShape] = useState<ThemeIconShapeId>('bubbly');
  const [fontStyle, setFontStyle] = useState<ThemeFontStyleId>('rounded');
  const [mascot, setMascot] = useState<ThemeMascotId>('peach-bear');
  const [bgColor, setBgColor] = useState('#F8F1E7');
  const [sidebarColor, setSidebarColor] = useState('#F2E7D8');
  const [cardColor, setCardColor] = useState('#FFFDF9');
  const [borderColor, setBorderColor] = useState('#E4D4BE');
  const [accentColor, setAccentColor] = useState('#B57B50');
  const [accentSoftColor, setAccentSoftColor] = useState('#F6E8D7');
  const [textColor, setTextColor] = useState('#241E18');
  const [mutedColor, setMutedColor] = useState('#65594C');

  const handleSwitchBuilderMode = (nextDark: boolean) => {
    if (nextDark === isDark) return;
    // Save current mode's customized colors before switching so user edits are NEVER lost
    const currentSnapshot: SurfaceDraft = {
      bg: bgColor,
      sidebar: sidebarColor,
      card: cardColor,
      border: borderColor,
      accentSoft: accentSoftColor,
      text: textColor,
      muted: mutedColor,
      cardStyle,
    };
    if (isDark) {
      darkDraftRef.current = currentSnapshot;
    } else {
      lightDraftRef.current = currentSnapshot;
    }
    const target = nextDark ? darkDraftRef.current : lightDraftRef.current;
    setIsDark(nextDark);
    setBgColor(target.bg);
    setSidebarColor(target.sidebar);
    setCardColor(target.card);
    setBorderColor(target.border);
    setAccentSoftColor(target.accentSoft);
    setTextColor(target.text);
    setMutedColor(target.muted);
    setCardStyle(target.cardStyle);
  };

  const readabilityCheck = useMemo(
    () =>
      ensureReadableThemeColors(
        {
          bg: bgColor,
          sidebar: sidebarColor,
          card: cardColor,
          border: borderColor,
          accent: accentColor,
          accentSoft: accentSoftColor,
          text: textColor,
          muted: mutedColor,
        },
        isDark
      ),
    [bgColor, sidebarColor, cardColor, borderColor, accentColor, accentSoftColor, textColor, mutedColor, isDark]
  );

  const previewPatternStyle = useMemo(
    () => getThemePatternStyle(pattern, isDark, accentColor, accentSoftColor),
    [pattern, isDark, accentColor, accentSoftColor]
  );

  const applyRecipe = (r: (typeof QUICK_CUSTOM_RECIPES)[number]) => {
    const nextText = r.isDark ? '#F8FAFC' : '#241E18';
    const nextMuted = r.isDark ? '#CBD5E1' : '#65594C';
    const draft: SurfaceDraft = {
      bg: r.bg,
      sidebar: r.sidebar,
      card: r.card,
      border: r.border,
      accentSoft: r.accentSoft,
      text: nextText,
      muted: nextMuted,
      cardStyle: r.cardStyle,
    };
    if (r.isDark) darkDraftRef.current = draft;
    else lightDraftRef.current = draft;

    setName(r.label);
    setEmoji(r.emoji);
    setIsDark(r.isDark);
    setPattern(r.pattern);
    setCardStyle(r.cardStyle);
    setIconShape(r.iconShape);
    setFontStyle(r.fontStyle);
    setMascot(r.mascot);
    setBgColor(r.bg);
    setSidebarColor(r.sidebar);
    setCardColor(r.card);
    setBorderColor(r.border);
    setAccentColor(r.accent);
    setAccentSoftColor(r.accentSoft);
    setTextColor(nextText);
    setMutedColor(nextMuted);
  };

  const handleSaveCustom = () => {
    const cleanName = name.trim() || 'Theme của tôi';
    const created: AppThemeDefinition = {
      id: `custom_${Date.now()}`,
      name: cleanName,
      emoji,
      category: 'custom',
      description: 'Theme tự thiết kế cá nhân',
      isDark,
      isCustom: true,
      moodKey: 'custom',
      pattern,
      cardStyle,
      iconShape,
      fontStyle,
      mascot,
      colors: readabilityCheck.colors,
    };
    const nextList = saveCustomTheme(created);
    setCustomThemes(nextList);
    if (pinOnSave) {
      const nextPins = togglePinThemeId(created.id);
      setPinnedIds(nextPins);
      onPinnedThemesChanged?.(nextPins);
    }
    onSelectTheme(created);
    onNotify(`Đã tạo & áp dụng theme "${created.name}"${pinOnSave ? ' (đã ghim vào thanh nhanh)' : ''}!`);
    setTab('gallery');
    setCategoryFilter('all');
  };

  const handleTogglePin = (themeId: string, themeName: string) => {
    const next = togglePinThemeId(themeId);
    setPinnedIds(next);
    onPinnedThemesChanged?.(next);
    const isNowPinned = next.includes(themeId);
    onNotify(
      isNowPinned
        ? `Đã ghim "${themeName}" vào thanh đổi nhanh bên trái!`
        : `Đã bỏ ghim "${themeName}" khỏi thanh đổi nhanh.`
    );
  };

  const handleAutoPinFrequent = () => {
    const next = autoPinMostFrequentThemes();
    setPinnedIds(next);
    setUsageCounts(loadThemeUsageCounts());
    onPinnedThemesChanged?.(next);
    onNotify('Đã tự động ghim 5 theme bạn dùng nhiều nhất vào thanh đổi nhanh!');
  };

  const handleDeleteCustom = (id: string) => {
    const next = deleteCustomTheme(id);
    setCustomThemes(next);
    if (activeThemeId === id) {
      onSelectTheme(BUILT_IN_THEMES[0]);
    }
    onNotify('Đã xóa theme tùy chỉnh.');
  };

  const handleCopyShareCode = async (theme: AppThemeDefinition) => {
    const code = encodeThemeShareCode(theme);
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(theme.id);
      onNotify(`Đã sao chép mã chia sẻ theme "${theme.name}"!`);
      setTimeout(() => setCopiedId((prev) => (prev === theme.id ? null : prev)), 2200);
    } catch {
      onNotify('Không sao chép tự động được.', 'error');
    }
  };

  const handleImportCode = () => {
    const decoded = decodeThemeShareCode(importCode);
    if (!decoded) {
      onNotify('Mã theme chưa hợp lệ (phải bắt đầu bằng PF-THEME-...).', 'error');
      return;
    }
    const nextList = saveCustomTheme(decoded);
    setCustomThemes(nextList);
    onSelectTheme(decoded);
    setImportCode('');
    onNotify(`Đã nhập & áp dụng theme "${decoded.name}"!`);
  };

  const allThemes = [...BUILT_IN_THEMES, ...customThemes];
  const activeThemeObj = allThemes.find((t) => t.id === activeThemeId) ?? BUILT_IN_THEMES[0];

  const handleUploadCustomWallpaper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setWallpaperUploading(true);
    try {
      const res = await processWallpaperFileToDataUrl(file);
      if (!res.ok) {
        onNotify(res.error, 'error');
        return;
      }
      const saved = saveCustomWallpaperDataUrl(res.dataUrl);
      if (!saved) {
        onNotify('Ảnh nền sau khi nén vẫn vượt dung lượng bộ nhớ trình duyệt.', 'error');
        return;
      }
      setCustomWallpaper(res.dataUrl);
      onSelectTheme(activeThemeObj);
      onNotify('Đã đặt ảnh nhân vật của bạn làm hình nền toàn màn hình!');
    } finally {
      setWallpaperUploading(false);
    }
  };

  const handleClearCustomWallpaper = () => {
    saveCustomWallpaperDataUrl(null);
    setCustomWallpaper(null);
    onSelectTheme(activeThemeObj);
    onNotify('Đã gỡ ảnh nền tự tải — quay lại nền mặc định của theme.');
  };

  const renderWallpaperUploadBanner = () => (
    <div
      data-testid="custom-wallpaper-upload-card"
      className="p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/35 bg-indigo-50/60 dark:bg-indigo-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        {customWallpaper ? (
          <img
            src={customWallpaper}
            alt="Ảnh nền tự tải"
            className="w-12 h-12 rounded-xl object-cover border border-indigo-300 dark:border-indigo-500/50 shrink-0"
          />
        ) : (
          <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <ImagePlus className="w-5 h-5" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
            🖼️ Tự tải ảnh nhân vật yêu thích làm nền
          </p>
          <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Tự nén nhẹ trên trình duyệt, lưu cục bộ &amp; giữ tương phản chữ rõ nét trên mọi theme.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-testid="custom-wallpaper-upload-btn"
          disabled={wallpaperUploading}
          onClick={() => wallpaperInputRef.current?.click()}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          {wallpaperUploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" />
          )}
          <span>{customWallpaper ? 'Đổi ảnh nền' : 'Chọn ảnh từ máy'}</span>
        </button>
        {customWallpaper && (
          <button
            type="button"
            data-testid="custom-wallpaper-clear-btn"
            onClick={handleClearCustomWallpaper}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-500/35 bg-white dark:bg-zinc-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa ảnh nền</span>
          </button>
        )}
      </div>
    </div>
  );

  const filteredThemes =
    categoryFilter === 'all'
      ? allThemes
      : allThemes.filter((t) => t.category === categoryFilter);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kho Giao Diện & Tự Tạo Theme (10+ Phong Cách UX/UI)"
      subtitle="Chuyển đổi mượt giữa Pastel, Anime, Lo-Fi, Vintage, Cyber Neon kèm linh vật động viên — hoặc tự thiết kế theme riêng"
      maxWidthClass="max-w-4xl"
      disablePanelBlur
    >
      <div className="space-y-4">
        <input
          ref={wallpaperInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleUploadCustomWallpaper}
          className="hidden"
        />
        {/* Top Mode Switcher + Auto-Suggest Frequent Pins */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] ${
                tab === 'gallery'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Kho Theme ({allThemes.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('builder')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-[transform,opacity,background-color,border-color] ${
                tab === 'builder'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tự tạo Theme mới</span>
            </button>
          </div>

          {tab === 'gallery' && (
            <button
              type="button"
              onClick={handleAutoPinFrequent}
              className="px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
              title="Tự động chọn 5 theme bạn dùng nhiều nhất để ghim lên thanh đổi nhanh ở góc dưới Sidebar"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Đề xuất ghim theme hay dùng ({pinnedIds.length}/5)</span>
            </button>
          )}
        </div>

        {/* Optional Ambient Effects Selector (OFF by default, pointer-events-none, pauses on hidden tab) */}
        {onChangeAmbientOverlayMode && (
          <div
            data-testid="ambient-effect-picker"
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60"
          >
            <div className="text-[11px]">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                Hiệu ứng nền (mặc định tắt)
              </span>
              <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">
                · Không chắn bấm, tự dừng khi ẩn tab
              </span>
            </div>
            <div className="inline-flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'none', label: 'Tắt' },
                  { id: 'snow', label: '❄️ Tuyết' },
                  { id: 'rain', label: '🌧️ Mưa' },
                  { id: 'fireflies', label: '✨ Đom đóm' },
                ] as { id: AmbientOverlayMode; label: string }[]
              ).map((opt) => {
                const active = ambientOverlayMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`ambient-opt-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => onChangeAmbientOverlayMode(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                        : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* OPPO ColorOS-style Liquid Glass Transparency Customizer */}
        {onChangeLiquidGlassSettings && (() => {
          const glassPreview = computeLiquidGlassVars(draftGlass, false);
          const previewIsDark = activeThemeObj.isDark;
          const previewAlpha = previewIsDark
            ? glassPreview.darkAlpha
            : draftGlass.mode === 'extended'
            ? glassPreview.lightCardAlpha
            : glassPreview.lightAlpha;
          const modeLabelMap: Record<LiquidGlassMode, string> = {
            off: 'Tắt · Nền đặc 100%',
            subtle: 'Tinh tế · 4 bề mặt nổi',
            extended: 'Mở rộng · Toàn app',
          };
          const commitDraftGlass = (next: LiquidGlassSettings) => {
            setDraftGlass(next);
            applyLiquidGlassToDocument(next, activeThemeObj.isDark);
            onChangeLiquidGlassSettings(next);
          };
          return (
            <div
              data-testid="liquid-glass-customizer"
              className="p-3.5 rounded-2xl border border-zinc-200/85 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/65 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>Hiệu ứng Gương lỏng (Liquid Glass)</span>
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {modeLabelMap[draftGlass.mode]} · Khóa biên tương phản an toàn, không ảnh hưởng Phòng Focus tối
                  </p>
                </div>
                <span
                  data-testid="liquid-glass-status-pill"
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-indigo-100/90 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 shrink-0"
                >
                  {draftGlass.mode === 'off'
                    ? 'Tắt · 0px'
                    : `${draftGlass.transparency}% · Blur ${glassPreview.blurPx}px`}
                </span>
              </div>

              {/* 3 Quick Modes */}
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'off', title: 'Tắt', hint: 'Đặc 100%, nhẹ pin' },
                    { id: 'subtle', title: 'Tinh tế', hint: 'Chỉ 4 thanh nổi' },
                    { id: 'extended', title: 'Mở rộng', hint: 'Mặc định · Toàn app' },
                  ] as { id: LiquidGlassMode; title: string; hint: string }[]
                ).map((opt) => {
                  const selected = draftGlass.mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`glass-mode-${opt.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        commitDraftGlass({
                          ...draftGlass,
                          mode: opt.id,
                        })
                      }
                      className={`pf-pressable min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100 shadow-xs'
                          : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100/80 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className="block text-xs font-bold leading-tight">{opt.title}</span>
                      <span
                        className={`block text-[10px] mt-0.5 truncate ${
                          selected
                            ? 'text-zinc-300 dark:text-zinc-600'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* ColorOS Transparency Slider (zero App re-render during drag!) + Compact Live Mini Preview */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div
                  className={`sm:col-span-7 space-y-1.5 ${
                    draftGlass.mode === 'off' ? 'opacity-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <label
                      htmlFor="pf-glass-transparency-slider"
                      className="font-semibold text-zinc-800 dark:text-zinc-200"
                    >
                      Độ trong suốt
                    </label>
                    <span className="font-bold tabular-nums text-zinc-700 dark:text-zinc-300">
                      {draftGlass.transparency}% (Nền {Math.round(previewAlpha * 100)}%)
                    </span>
                  </div>
                  <input
                    id="pf-glass-transparency-slider"
                    data-testid="glass-transparency-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={draftGlass.mode === 'off'}
                    value={draftGlass.transparency}
                    style={
                      {
                        '--pf-slider-pct': `${draftGlass.transparency}%`,
                      } as React.CSSProperties
                    }
                    onChange={(e) => {
                      const next: LiquidGlassSettings = {
                        ...draftGlass,
                        transparency: Number(e.target.value),
                      };
                      setDraftGlass(next);
                      applyLiquidGlassToDocument(next, activeThemeObj.isDark);
                    }}
                    onPointerUp={() => onChangeLiquidGlassSettings(draftGlass)}
                    onKeyUp={() => onChangeLiquidGlassSettings(draftGlass)}
                    onBlur={() => onChangeLiquidGlassSettings(draftGlass)}
                    className="pf-glass-slider w-full"
                  />
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 dark:text-zinc-500">
                    <span>Đặc rõ (0%)</span>
                    <span>Cân bằng (50%)</span>
                    <span>Trong tối đa (100%)</span>
                  </div>
                </div>

                {/* Compact Live Glass Preview Swatch */}
                <div
                  data-testid="glass-live-preview"
                  className="sm:col-span-5 relative h-16 rounded-xl overflow-hidden border border-zinc-200/80 dark:border-zinc-700/80 p-2 flex items-center justify-center"
                  style={{
                    background: previewIsDark
                      ? 'linear-gradient(135deg, #1e1b4b 0%, #0f766e 50%, #312e81 100%)'
                      : 'linear-gradient(135deg, #a7f3d0 0%, #c7d2fe 52%, #fde68a 100%)',
                  }}
                >
                  <div
                    className="w-full h-full rounded-lg px-2.5 flex items-center justify-between border"
                    style={{
                      backgroundColor:
                        draftGlass.mode === 'off'
                          ? previewIsDark
                            ? '#18181b'
                            : '#ffffff'
                          : previewIsDark
                          ? `rgba(17, 22, 34, ${glassPreview.darkAlpha})`
                          : `rgba(255, 255, 255, ${previewAlpha})`,
                      backgroundImage:
                        draftGlass.mode === 'off'
                          ? 'none'
                          : previewIsDark
                          ? 'linear-gradient(155deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 50%, rgba(255,255,255,0.06) 100%)'
                          : 'linear-gradient(155deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 48%, rgba(255,255,255,0.22) 100%)',
                      WebkitBackdropFilter:
                        draftGlass.mode === 'off'
                          ? 'none'
                          : `blur(${glassPreview.blurPx}px) saturate(${glassPreview.saturatePct}%)`,
                      backdropFilter:
                        draftGlass.mode === 'off'
                          ? 'none'
                          : `blur(${glassPreview.blurPx}px) saturate(${glassPreview.saturatePct}%)`,
                      borderColor: previewIsDark
                        ? 'rgba(255, 255, 255, 0.16)'
                        : 'rgba(255, 255, 255, 0.68)',
                      boxShadow: previewIsDark
                        ? 'inset 0 1px 1px rgba(255, 255, 255, 0.16)'
                        : 'inset 0 1px 1px rgba(255, 255, 255, 0.78)',
                    }}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-[11px] font-bold truncate ${
                          previewIsDark ? 'text-white' : 'text-zinc-900'
                        }`}
                      >
                        Xem trước kính lỏng
                      </p>
                      <p
                        className={`text-[10px] truncate ${
                          previewIsDark ? 'text-zinc-300' : 'text-zinc-600'
                        }`}
                      >
                        Chữ luôn sắc nét
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                        previewIsDark
                          ? 'bg-white/15 text-white'
                          : 'bg-zinc-900/10 text-zinc-900'
                      }`}
                    >
                      {Math.round(previewAlpha * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {tab === 'gallery' ? (
          <div className="space-y-4">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`theme-cat-${cat.id}`}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white'
                      : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Prominent Custom Character Wallpaper Upload in Anime & Lo-Fi tab (or when active) */}
            {(categoryFilter === 'anime-lofi' || categoryFilter === 'custom' || customWallpaper) &&
              renderWallpaperUploadBanner()}

            {/* Theme Cards Grid (single scroll container on mobile, bounded scroll with layout/paint containment on desktop) */}
            <div
              style={{ contain: 'layout paint' }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:max-h-[54vh] sm:overflow-y-auto pr-1"
            >
              {filteredThemes.map((t) => {
                const isSelected = activeThemeId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl border p-3 transition-[transform,opacity,background-color,border-color] flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/40 dark:bg-indigo-500/10'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`theme-card-${t.id}`}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        onSelectTheme(t, {
                          x: e.clientX || rect.left + rect.width / 2,
                          y: e.clientY || rect.top + rect.height / 2,
                        });
                      }}
                      className="text-left space-y-2.5 w-full"
                    >
                      {/* Visual Mini UI Swatch (shows Anime wallpaper preview when present!) */}
                      <div
                        className="h-20 rounded-xl border overflow-hidden flex p-1.5 gap-1.5 relative bg-cover bg-center"
                        style={{
                          backgroundColor: t.colors.bg,
                          backgroundImage: t.backgroundImage
                            ? `${
                                t.backgroundOverlay ||
                                'linear-gradient(135deg, rgba(15,15,25,0.45), rgba(15,15,25,0.55))'
                              }, url("${t.backgroundImage}")`
                            : undefined,
                          borderColor: t.colors.border,
                        }}
                      >
                        <div
                          className="w-8 rounded-lg h-full shrink-0 border"
                          style={{
                            backgroundColor: t.colors.sidebar,
                            borderColor: t.colors.border,
                          }}
                        />
                        <div className="flex-1 grid grid-cols-2 gap-1.5">
                          <div
                            className="rounded-lg border p-1.5 flex flex-col justify-between relative"
                            style={{
                              backgroundColor: t.colors.card,
                              borderColor: t.colors.border,
                            }}
                          >
                            <span
                              className="w-6 h-1.5 rounded-full"
                              style={{ backgroundColor: t.colors.accent }}
                            />
                            <span
                              className="w-full h-2 rounded"
                              style={{ backgroundColor: t.colors.accentSoft }}
                            />
                          </div>
                          <div
                            className="rounded-lg border p-1.5 flex flex-col justify-between"
                            style={{
                              backgroundColor: t.colors.card,
                              borderColor: t.colors.border,
                            }}
                          >
                            <span
                              className="w-8 h-1.5 rounded-full opacity-40"
                              style={{ backgroundColor: t.colors.text }}
                            />
                            <span
                              className={`w-5 h-5 ml-auto ${
                                t.iconShape === 'bubbly' ? 'rounded-full' : 'rounded-md'
                              }`}
                              style={{ backgroundColor: t.colors.accent }}
                            />
                          </div>
                        </div>
                        {t.mascot !== 'none' && (
                          <div className="absolute bottom-1 right-1 bg-white/80 dark:bg-zinc-900/80 rounded-full p-0.5 shadow-xs">
                            <MascotAvatarSvg mascot={t.mascot} className="w-5 h-5" />
                          </div>
                        )}
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {t.emoji} {t.name}
                          </p>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 shrink-0">
                            {t.fontStyle === 'serif'
                              ? 'Serif'
                              : t.mascot !== 'none'
                              ? 'Có Linh vật'
                              : t.isDark
                              ? 'Dark'
                              : 'Tối giản'}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                          {t.description}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(t.id, t.name)}
                          className={`text-[10px] font-bold inline-flex items-center gap-0.5 transition-colors ${
                            pinnedIds.includes(t.id)
                              ? 'text-indigo-600 dark:text-indigo-300'
                              : 'text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-300'
                          }`}
                          title={
                            pinnedIds.includes(t.id)
                              ? 'Đang ghim trên thanh nhanh Sidebar (bấm để bỏ ghim)'
                              : 'Ghim lên thanh đổi nhanh Sidebar'
                          }
                        >
                          {pinnedIds.includes(t.id) ? (
                            <>
                              <Pin className="w-3 h-3 fill-current" />
                              <span>Đã ghim</span>
                            </>
                          ) : (
                            <>
                              <PinOff className="w-3 h-3" />
                              <span>Ghim</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyShareCode(t)}
                          className="text-[10px] font-semibold text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-300 inline-flex items-center gap-0.5"
                        >
                          {copiedId === t.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-500" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="w-3 h-3" />
                              <span>Mã</span>
                            </>
                          )}
                        </button>
                      </div>

                      {t.isCustom ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustom(t.id)}
                          className="text-[10px] font-semibold text-rose-500 hover:text-rose-600 inline-flex items-center gap-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                          Xóa
                        </button>
                      ) : (
                        <span className="text-[10px] text-zinc-400">
                          {(usageCounts[t.id] ?? 0) > 0
                            ? `${usageCounts[t.id]} lượt dùng`
                            : t.cardStyle === 'washi'
                            ? 'Washi'
                            : t.isDark
                            ? 'Dark'
                            : 'Gọn nhẹ'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add New Theme Card */}
              <button
                type="button"
                onClick={() => setTab('builder')}
                className="rounded-2xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 p-4 flex flex-col items-center justify-center gap-2 text-center min-h-[170px] transition-colors group"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  Thêm Theme mới của bạn
                </p>
                <p className="text-[11px] text-zinc-500">
                  Chọn màu, font chữ, linh vật &amp; họa tiết riêng
                </p>
              </button>
            </div>

            {/* Import Friend Theme Code */}
            <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-indigo-500" />
                  Nhập Theme từ mã chia sẻ của bạn bè
                </p>
                <input
                  type="text"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  placeholder="Dán mã PF-THEME-... vào đây"
                  className="mt-1.5 w-full px-3 py-1.5 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                />
              </div>
              <button
                type="button"
                onClick={handleImportCode}
                className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold shrink-0 self-end"
              >
                Cài Theme
              </button>
            </div>
          </div>
        ) : (
          /* CUSTOM THEME BUILDER */
          <div className="space-y-4">
            {renderWallpaperUploadBanner()}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 space-y-3.5">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-zinc-500">Công thức phối nhanh:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_CUSTOM_RECIPES.map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      onClick={() => applyRecipe(r)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-zinc-200 dark:border-zinc-700 hover:border-indigo-400 inline-flex items-center gap-1.5"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: r.accent }}
                      />
                      <span>
                        {r.emoji} {r.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Tên Theme
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Trà Sữa Kem..."
                    className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Nền Sáng / Tối
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <button
                      type="button"
                      data-testid="theme-mode-light-btn"
                      onClick={() => handleSwitchBuilderMode(false)}
                      className={`py-1 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 ${
                        !isDark ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-500'
                      }`}
                    >
                      <Sun className="w-3 h-3" /> Sáng
                    </button>
                    <button
                      type="button"
                      data-testid="theme-mode-dark-btn"
                      onClick={() => handleSwitchBuilderMode(true)}
                      className={`py-1 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 ${
                        isDark ? 'bg-zinc-800 text-white shadow-xs' : 'text-zinc-500'
                      }`}
                    >
                      <Moon className="w-3 h-3" /> Tối
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`w-7 h-7 rounded-lg border text-sm flex items-center justify-center ${
                      emoji === em
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'bg', label: 'Nền trang', val: bgColor, set: setBgColor },
                  { id: 'sidebar', label: 'Thanh menu', val: sidebarColor, set: setSidebarColor },
                  { id: 'card', label: 'Màu thẻ', val: cardColor, set: setCardColor },
                  { id: 'border', label: 'Màu viền', val: borderColor, set: setBorderColor },
                  { id: 'accent', label: 'Màu nhấn', val: accentColor, set: setAccentColor },
                  { id: 'accentSoft', label: 'Nhấn nhẹ', val: accentSoftColor, set: setAccentSoftColor },
                  { id: 'text', label: 'Màu chữ', val: textColor, set: setTextColor },
                ].map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 cursor-pointer"
                  >
                    <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 truncate">
                      {c.label}
                    </span>
                    <input
                      type="color"
                      data-testid={`theme-color-${c.id}`}
                      value={c.val}
                      onChange={(e) => c.set(e.target.value)}
                      className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                    />
                  </label>
                ))}
              </div>

              {readabilityCheck.textAdjusted && (
                <div
                  role="alert"
                  data-testid="theme-contrast-warning"
                  className="flex items-start gap-2 rounded-xl border border-amber-300/80 dark:border-amber-600/60 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    Độ tương phản chữ quá thấp ({readabilityCheck.originalTextContrast.toFixed(1)}:1 &lt; 4.5:1) — đã tự đổi màu chữ sang{' '}
                    <strong>{readabilityCheck.colors.text}</strong> ({readabilityCheck.resolvedTextContrast.toFixed(1)}:1) để luôn dễ đọc.
                  </span>
                </div>
              )}

              {/* UX/UI Modifiers: Pattern, Card, Icon, Font, Mascot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Họa tiết nền
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'dots', label: 'Chấm' },
                        { id: 'grid', label: 'Lưới' },
                        { id: 'aurora', label: 'Cực quang' },
                        { id: 'none', label: 'Trơn' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPattern(p.id)}
                        className={`py-1 rounded-lg text-[10px] font-semibold border ${
                          pattern === p.id
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                    Kiểu chữ &amp; Icon
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'rounded', icon: 'bubbly', label: 'Mềm mại' },
                        { id: 'sans', icon: 'rounded', label: 'Hiện đại' },
                        { id: 'serif', icon: 'sharp', label: 'Vintage Serif' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setFontStyle(opt.id);
                          setIconShape(opt.icon);
                        }}
                        className={`py-1 rounded-lg text-[10px] font-semibold border ${
                          fontStyle === opt.id
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Linh vật động viên (Mascot ở góc thẻ chào)
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Tắt' },
                      { id: 'mochi-cat', label: 'Mèo Mochi' },
                      { id: 'matcha-fox', label: 'Cáo Matcha' },
                      { id: 'peach-bear', label: 'Gấu Đào' },
                      { id: 'lofi-owl', label: 'Cú Lo-Fi' },
                    ] as { id: ThemeMascotId; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMascot(m.id)}
                      className={`py-1.5 px-1 rounded-xl border text-[10px] font-semibold flex flex-col items-center gap-1 ${
                        mascot === m.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
                      }`}
                    >
                      {m.id === 'none' ? (
                        <span className="h-6 flex items-center text-xs">🚫</span>
                      ) : (
                        <MascotAvatarSvg mascot={m.id} className="w-6 h-6" />
                      )}
                      <span className="truncate w-full text-center">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Interactive Preview */}
            <div className="md:col-span-5 flex flex-col justify-between gap-4">
              <div
                data-testid="theme-live-preview"
                className="rounded-2xl border p-4 space-y-3 flex-1 flex flex-col justify-between"
                style={{
                  backgroundColor: bgColor,
                  borderColor,
                  color: readabilityCheck.colors.text,
                  fontFamily:
                    fontStyle === 'serif' ? 'Georgia, Cambria, "Times New Roman", serif' : undefined,
                  backgroundImage: previewPatternStyle.backgroundImage,
                  backgroundSize: previewPatternStyle.backgroundSize,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">
                    {emoji} {name || 'Theme của bạn'}
                  </span>
                  {mascot !== 'none' && <MascotAvatarSvg mascot={mascot} className="w-8 h-8 shrink-0" />}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div
                    className="relative rounded-xl border p-3 space-y-1.5"
                    style={{ backgroundColor: cardColor, borderColor }}
                  >
                    {cardStyle === 'washi' && (
                      <span
                        className="pf-washi-tape"
                        style={{ backgroundColor: accentColor, width: '38px', height: '10px' }}
                      />
                    )}
                    <p className="text-[11px] font-bold">Focus Room</p>
                    <p className="text-[10px] opacity-65">Học chung cực chill</p>
                  </div>
                  <div
                    className="relative rounded-xl border p-3 space-y-1.5"
                    style={{ backgroundColor: cardColor, borderColor }}
                  >
                    {cardStyle === 'washi' && (
                      <span
                        className="pf-washi-tape"
                        style={{ backgroundColor: '#60A5FA', width: '38px', height: '10px' }}
                      />
                    )}
                    <p className="text-[11px] font-bold">Ôn Thi AI</p>
                    <p className="text-[10px] opacity-65">PDF → Đề &amp; Thẻ</p>
                  </div>
                </div>

                <div
                  className="px-3 py-2 rounded-xl text-[11px] font-bold text-center"
                  style={{
                    backgroundColor: accentColor,
                    color: getReadableAccentTextColor(accentColor),
                  }}
                >
                  Nút hành động chính
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinOnSave}
                  onChange={(e) => setPinOnSave(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                <span>Tự động ghim theme mới này vào thanh đổi nhanh Sidebar</span>
              </label>

              <button
                type="button"
                onClick={handleSaveCustom}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Lưu &amp; Áp dụng Theme này</span>
              </button>
            </div>
          </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
