import { loadCustomWallpaperDataUrl } from './wallpaperUpload';

export type BuiltInThemeId =
  | 'scrapbook'
  | 'peach'
  | 'lavender'
  | 'matcha'
  | 'anime-sakura'
  | 'anime-leaf'
  | 'anime-cursed'
  | 'anime-scout'
  | 'anime-dragon'
  | 'anime-reaper'
  | 'lofi-cafe'
  | 'vintage'
  | 'light'
  | 'midnight'
  | 'cyber-neon';

export type ThemeCategory = 'pastel' | 'anime-lofi' | 'vintage-minimal' | 'dark-cyber' | 'custom';
export type ThemePatternId = 'none' | 'dots' | 'grid' | 'aurora';
export type ThemeCardStyleId = 'clean' | 'washi' | 'glass';
export type ThemeIconShapeId = 'rounded' | 'bubbly' | 'sharp';
export type ThemeFontStyleId = 'sans' | 'rounded' | 'serif';
export type ThemeMascotId = 'none' | 'mochi-cat' | 'matcha-fox' | 'peach-bear' | 'lofi-owl';

export interface AppThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  category: ThemeCategory;
  description: string;
  isDark: boolean;
  isCustom?: boolean;
  moodKey: BuiltInThemeId | 'custom';
  pattern: ThemePatternId;
  cardStyle: ThemeCardStyleId;
  iconShape: ThemeIconShapeId;
  fontStyle: ThemeFontStyleId;
  mascot: ThemeMascotId;
  /** Optional full-bleed background wallpaper (built-in /themes/* or custom data URL) */
  backgroundImage?: string;
  /** Soft tinted CSS overlay rendered above backgroundImage to keep >= 4.5:1 WCAG readability */
  backgroundOverlay?: string;
  colors: {
    bg: string;
    sidebar: string;
    card: string;
    border: string;
    accent: string;
    accentSoft: string;
    text: string;
    muted: string;
  };
}

export const BUILT_IN_THEMES: AppThemeDefinition[] = [
  {
    id: 'scrapbook',
    name: 'Sổ Tay Pastel',
    emoji: '📓',
    category: 'pastel',
    description: 'Giấy kem ấm áp, chấm bi sổ tay & thẻ washi tape pastel kèm linh vật đáng yêu',
    isDark: false,
    moodKey: 'scrapbook',
    pattern: 'dots',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'peach-bear',
    colors: {
      bg: '#FAF5EB',
      sidebar: '#F4EDE0',
      card: '#FFFDF8',
      border: '#E5D8C5',
      accent: '#B84A2E',
      accentSoft: '#FDEEE8',
      text: '#2B241D',
      muted: '#65594C',
    },
  },
  {
    id: 'peach',
    name: 'Đào Năng Động',
    emoji: '🍑',
    category: 'pastel',
    description: 'Tông đào cam tươi tắn, icon bo tròn mềm mại & Gấu Đào cổ vũ mỗi ngày',
    isDark: false,
    moodKey: 'peach',
    pattern: 'dots',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'peach-bear',
    colors: {
      bg: '#FFF4ED',
      sidebar: '#FDE9DC',
      card: '#FFFBF8',
      border: '#F7D2BC',
      accent: '#B83C1F',
      accentSoft: '#FFE6DC',
      text: '#331E18',
      muted: '#704E44',
    },
  },
  {
    id: 'lavender',
    name: 'Lavender Mộng Mơ',
    emoji: '🦋',
    category: 'pastel',
    description: 'Sắc tím oải hương dịu ngọt, bo tròn tinh tế & Mèo Mochi đồng hành',
    isDark: false,
    moodKey: 'lavender',
    pattern: 'dots',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'mochi-cat',
    colors: {
      bg: '#F4F1FF',
      sidebar: '#EBE5FE',
      card: '#FDFCFF',
      border: '#D9CEFC',
      accent: '#6241E0',
      accentSoft: '#EAE4FF',
      text: '#231C3A',
      muted: '#5D527D',
    },
  },
  {
    id: 'matcha',
    name: 'Matcha Dịu Mắt',
    emoji: '🍵',
    category: 'pastel',
    description: 'Xanh trà dịu mắt giảm ánh sáng xanh, icon bo mềm & Cáo Matcha điềm tĩnh',
    isDark: false,
    moodKey: 'matcha',
    pattern: 'aurora',
    cardStyle: 'clean',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'matcha-fox',
    colors: {
      bg: '#E7EFE2',
      sidebar: '#DCE7D6',
      card: '#F6FAF2',
      border: '#C7D9BF',
      accent: '#2F7A50',
      accentSoft: '#DFEEE3',
      text: '#16261D',
      muted: '#4A6151',
    },
  },
  {
    id: 'anime-sakura',
    name: 'Sakura Anime',
    emoji: '🌸',
    category: 'anime-lofi',
    description: 'Bầu trời hoàng hôn anime hồng phấn, ánh sáng mượt & Mèo Mochi cực GenZ',
    isDark: false,
    moodKey: 'anime-sakura',
    pattern: 'aurora',
    cardStyle: 'washi',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'mochi-cat',
    colors: {
      bg: '#FDF0F6',
      sidebar: '#FBE4EE',
      card: '#FFFBFD',
      border: '#F2CADC',
      accent: '#BE2965',
      accentSoft: '#FCE3EE',
      text: '#311725',
      muted: '#704459',
    },
  },
  {
    id: 'anime-leaf',
    name: 'Làng Lá Hỏa Chí',
    emoji: '🍥',
    category: 'anime-lofi',
    description: 'Tranh nền Làng Lá nắng chiều ấm, sắc cam hỏa chí & xanh lá cùng bóng ninja',
    isDark: false,
    moodKey: 'anime-leaf',
    pattern: 'none',
    cardStyle: 'glass',
    iconShape: 'bubbly',
    fontStyle: 'rounded',
    mascot: 'matcha-fox',
    backgroundImage: '/themes/anime-leaf.jpg',
    backgroundOverlay:
      'linear-gradient(135deg, rgba(253, 244, 231, 0.72), rgba(255, 251, 245, 0.78))',
    colors: {
      bg: '#FDF4E7',
      sidebar: '#F8EBD8',
      card: '#FFFBF5',
      border: '#E8CFB0',
      accent: '#D9531E',
      accentSoft: '#FDE8D4',
      text: '#23170E',
      muted: '#5C4332',
    },
  },
  {
    id: 'anime-cursed',
    name: 'Chú Lực Đêm Sâu',
    emoji: '🌀',
    category: 'anime-lofi',
    description: 'Tranh nền đêm chú lực xanh băng & đỏ thẫm, thẻ kính tối tương phản cao',
    isDark: true,
    moodKey: 'anime-cursed',
    pattern: 'none',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'lofi-owl',
    backgroundImage: '/themes/anime-cursed.jpg',
    backgroundOverlay:
      'linear-gradient(135deg, rgba(11, 13, 24, 0.72), rgba(18, 22, 41, 0.80))',
    colors: {
      bg: '#0B0D18',
      sidebar: '#0F1324',
      card: '#121629',
      border: '#252E4D',
      accent: '#38BDF8',
      accentSoft: '#162447',
      text: '#F1F5F9',
      muted: '#94A3B8',
    },
  },
  {
    id: 'anime-scout',
    name: 'Đôi Cánh Trinh Sát',
    emoji: '🛡️',
    category: 'anime-lofi',
    description: 'Tranh nền tường thành xanh rêu cổ điển, sắc giấy kem & nâu da ấm áp',
    isDark: false,
    moodKey: 'anime-scout',
    pattern: 'none',
    cardStyle: 'glass',
    iconShape: 'sharp',
    fontStyle: 'serif',
    mascot: 'none',
    backgroundImage: '/themes/anime-scout.jpg',
    backgroundOverlay:
      'linear-gradient(135deg, rgba(242, 239, 230, 0.74), rgba(250, 248, 242, 0.80))',
    colors: {
      bg: '#F2EFE6',
      sidebar: '#E8E3D5',
      card: '#FAF8F2',
      border: '#CFC7B4',
      accent: '#2E5339',
      accentSoft: '#DFEBE2',
      text: '#1E241E',
      muted: '#4C564C',
    },
  },
  {
    id: 'anime-dragon',
    name: 'Chiến Binh Rồng',
    emoji: '🐉',
    category: 'anime-lofi',
    description: 'Đỉnh núi chạng vạng & mây hào quang vàng cam bùng năng lượng tập trung sâu',
    isDark: true,
    moodKey: 'anime-dragon',
    pattern: 'none',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'none',
    backgroundImage: '/themes/anime-dragon.svg',
    backgroundOverlay:
      'linear-gradient(135deg, rgba(13, 19, 36, 0.62), rgba(20, 29, 53, 0.72))',
    colors: {
      bg: '#0D1324',
      sidebar: '#111A30',
      card: '#141D35',
      border: '#28385C',
      accent: '#F97316',
      accentSoft: '#2E1E16',
      text: '#F8FAFC',
      muted: '#9EB0CE',
    },
  },
  {
    id: 'anime-reaper',
    name: 'Mực Đêm Tử Thần',
    emoji: '⚔️',
    category: 'anime-lofi',
    description: 'Trăng tròn bạc, cổng Torii mực tàu & đốm linh hồn đỏ thắm/xanh băng cực sắc nét',
    isDark: true,
    moodKey: 'anime-reaper',
    pattern: 'none',
    cardStyle: 'glass',
    iconShape: 'sharp',
    fontStyle: 'sans',
    mascot: 'lofi-owl',
    backgroundImage: '/themes/anime-reaper.svg',
    backgroundOverlay:
      'linear-gradient(135deg, rgba(10, 10, 15, 0.62), rgba(20, 20, 29, 0.72))',
    colors: {
      bg: '#0A0A0F',
      sidebar: '#101018',
      card: '#14141D',
      border: '#2B2B3D',
      accent: '#E11D48',
      accentSoft: '#2D1420',
      text: '#F8FAFC',
      muted: '#A3A3B8',
    },
  },
  {
    id: 'lofi-cafe',
    name: 'Lo-Fi Cafe Đêm',
    emoji: '🎧',
    category: 'anime-lofi',
    description: 'Gỗ espresso trầm ấm + đèn bàn hổ phách & Cú Đêm Lo-Fi siêu chill',
    isDark: true,
    moodKey: 'lofi-cafe',
    pattern: 'aurora',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'lofi-owl',
    colors: {
      bg: '#15100E',
      sidebar: '#1C1512',
      card: '#241B17',
      border: '#3C2E27',
      accent: '#E89B4C',
      accentSoft: '#352315',
      text: '#F7EFE7',
      muted: '#B6A294',
    },
  },
  {
    id: 'vintage',
    name: 'Vintage Cổ Điển',
    emoji: '📜',
    category: 'vintage-minimal',
    description: 'Giấy cổ điển ấm, chữ tiêu đề Serif chuẩn Dark Academia & đồng thau tinh tế',
    isDark: false,
    moodKey: 'vintage',
    pattern: 'grid',
    cardStyle: 'clean',
    iconShape: 'sharp',
    fontStyle: 'serif',
    mascot: 'none',
    colors: {
      bg: '#F3EAD7',
      sidebar: '#EAE0C9',
      card: '#FBF6EA',
      border: '#D6C6A5',
      accent: '#8C5A2B',
      accentSoft: '#EFE2C6',
      text: '#2E2318',
      muted: '#6E5B45',
    },
  },
  {
    id: 'light',
    name: 'Sáng Tối Giản',
    emoji: '☀️',
    category: 'vintage-minimal',
    description: 'Trắng tinh gọn chuẩn Apple/Linear, tắt linh vật để tập trung tuyệt đối',
    isDark: false,
    moodKey: 'light',
    pattern: 'none',
    cardStyle: 'clean',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'none',
    colors: {
      bg: '#FAFAFA',
      sidebar: '#F4F4F5',
      card: '#FFFFFF',
      border: '#E4E4E7',
      accent: '#4F46E5',
      accentSoft: '#EEF2FF',
      text: '#18181B',
      muted: '#71717A',
    },
  },
  {
    id: 'midnight',
    name: 'Đêm Tối Obsidian',
    emoji: '🌌',
    category: 'dark-cyber',
    description: 'Nền tối Obsidian sâu chuẩn mắt đêm, cực quang dịu không chói',
    isDark: true,
    moodKey: 'midnight',
    pattern: 'aurora',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'none',
    colors: {
      bg: '#09090B',
      sidebar: '#111115',
      card: '#16161B',
      border: '#27272A',
      accent: '#4F46E5',
      accentSoft: '#1E1B4B',
      text: '#F4F4F5',
      muted: '#A1A1AA',
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    emoji: '🔮',
    category: 'dark-cyber',
    description: 'Không gian học đêm tím-cyan neon toàn phần với lưới phát sáng GenZ',
    isDark: true,
    moodKey: 'cyber-neon',
    pattern: 'grid',
    cardStyle: 'glass',
    iconShape: 'rounded',
    fontStyle: 'sans',
    mascot: 'lofi-owl',
    colors: {
      bg: '#0A0E1A',
      sidebar: '#0F1526',
      card: '#151D32',
      border: '#263454',
      accent: '#7C3AED',
      accentSoft: '#2E1065',
      text: '#F8FAFC',
      muted: '#94A3B8',
    },
  },
];

const ACTIVE_THEME_KEY = 'pathflow_active_theme_id_v2';
const CUSTOM_THEMES_KEY = 'pathflow_custom_themes_v1';
const PINNED_THEMES_KEY = 'pathflow_pinned_themes_v1';
const THEME_USAGE_KEY = 'pathflow_theme_usage_v1';
const DEFAULT_PINNED_IDS = ['scrapbook', 'peach', 'matcha', 'lofi-cafe', 'cyber-neon'];

export function loadThemeUsageCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(THEME_USAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function recordThemeUsage(themeId: string): Record<string, number> {
  const counts = loadThemeUsageCounts();
  counts[themeId] = (counts[themeId] ?? 0) + 1;
  try {
    localStorage.setItem(THEME_USAGE_KEY, JSON.stringify(counts));
  } catch {
    // ignore
  }
  return counts;
}

export function loadPinnedThemeIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_THEMES_KEY);
    if (!raw) return [...DEFAULT_PINNED_IDS];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed.slice(0, 5) : [...DEFAULT_PINNED_IDS];
  } catch {
    return [...DEFAULT_PINNED_IDS];
  }
}

export function savePinnedThemeIds(ids: string[]): string[] {
  const unique = Array.from(new Set(ids)).slice(0, 5);
  try {
    localStorage.setItem(PINNED_THEMES_KEY, JSON.stringify(unique));
  } catch {
    // ignore
  }
  return unique;
}

export function togglePinThemeId(themeId: string): string[] {
  const cur = loadPinnedThemeIds();
  if (cur.includes(themeId)) {
    const next = cur.filter((id) => id !== themeId);
    return savePinnedThemeIds(next.length > 0 ? next : [themeId]);
  }
  // Keep max 5 slots: push new pin to front (or replace oldest)
  const next = [themeId, ...cur].slice(0, 5);
  return savePinnedThemeIds(next);
}

export function autoPinMostFrequentThemes(): string[] {
  const counts = loadThemeUsageCounts();
  const all = getAllThemes();
  const sorted = [...all].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
  const picked = sorted.slice(0, 5).map((t) => t.id);
  return savePinnedThemeIds(picked);
}

export function getSidebarQuickThemes(pinnedIds?: string[]): AppThemeDefinition[] {
  const all = getAllThemes();
  const byId = new Map(all.map((t) => [t.id, t]));
  const counts = loadThemeUsageCounts();
  const pins = pinnedIds ?? loadPinnedThemeIds();

  const resolved: AppThemeDefinition[] = [];
  for (const id of pins) {
    const found = byId.get(id);
    if (found && !resolved.some((r) => r.id === found.id)) {
      resolved.push(found);
    }
  }
  if (resolved.length < 5) {
    const remaining = all
      .filter((t) => !resolved.some((r) => r.id === t.id))
      .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
    for (const r of remaining) {
      if (resolved.length >= 5) break;
      resolved.push(r);
    }
  }
  return resolved.slice(0, 5);
}

export function loadCustomThemes(): AppThemeDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<AppThemeDefinition>[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t) => Boolean(t?.id && t?.colors?.bg))
      .map((t) => {
        const isDark = Boolean(t.isDark);
        const rawColors: AppThemeDefinition['colors'] = {
          bg: t.colors!.bg,
          sidebar: t.colors!.sidebar || t.colors!.bg,
          card: t.colors!.card || (isDark ? '#18181B' : '#FFFFFF'),
          border: t.colors!.border || (isDark ? '#27272A' : '#E4E4E7'),
          accent: t.colors!.accent || '#6366F1',
          accentSoft: t.colors!.accentSoft || (isDark ? '#1E1B4B' : '#EEF2FF'),
          text: t.colors!.text || (isDark ? '#F4F4F5' : '#18181B'),
          muted: t.colors!.muted || (isDark ? '#94A3B8' : '#71717A'),
        };
        const readable = ensureReadableThemeColors(rawColors, isDark);
        return {
          id: String(t.id),
          name: t.name || 'Theme tùy chỉnh',
          emoji: t.emoji || '🎨',
          category: 'custom' as const,
          description: t.description || 'Theme tự thiết kế cá nhân',
          isDark,
          isCustom: true,
          moodKey: 'custom' as const,
          pattern: t.pattern || 'dots',
          cardStyle: t.cardStyle || 'washi',
          iconShape: t.iconShape || 'bubbly',
          fontStyle: t.fontStyle || 'rounded',
          mascot: t.mascot || 'mochi-cat',
          backgroundImage: t.backgroundImage,
          backgroundOverlay: t.backgroundOverlay,
          colors: readable.colors,
        };
      });
  } catch {
    return [];
  }
}

export function saveCustomTheme(theme: AppThemeDefinition): AppThemeDefinition[] {
  const existing = loadCustomThemes();
  const readable = ensureReadableThemeColors(theme.colors, theme.isDark);
  const normalized: AppThemeDefinition = {
    ...theme,
    category: 'custom',
    isCustom: true,
    moodKey: 'custom',
    colors: readable.colors,
  };
  const next = [normalized, ...existing.filter((t) => t.id !== normalized.id)].slice(0, 20);
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function deleteCustomTheme(themeId: string): AppThemeDefinition[] {
  const next = loadCustomThemes().filter((t) => t.id !== themeId);
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getAllThemes(): AppThemeDefinition[] {
  return [...BUILT_IN_THEMES, ...loadCustomThemes()];
}

export function getSavedActiveThemeId(): string {
  try {
    const saved = localStorage.getItem(ACTIVE_THEME_KEY);
    if (saved) return saved;
    const legacy = localStorage.getItem('pathflow_mood_theme_v1');
    if (legacy === 'matcha' || legacy === 'midnight' || legacy === 'light') return legacy;
  } catch {
    // ignore
  }
  return 'scrapbook';
}

export function resolveThemeById(themeId: string): AppThemeDefinition {
  const all = getAllThemes();
  // Backward compatibility if old 'sakura' id was saved
  if (themeId === 'sakura') {
    return all.find((t) => t.id === 'anime-sakura') ?? BUILT_IN_THEMES[0];
  }
  return all.find((t) => t.id === themeId) ?? BUILT_IN_THEMES[0];
}

const LAST_LIGHT_THEME_KEY = 'pathflow_last_light_theme_v1';
const LAST_DARK_THEME_KEY = 'pathflow_last_dark_theme_v1';

export function getSavedLastLightThemeId(): string {
  try {
    const saved = localStorage.getItem(LAST_LIGHT_THEME_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  return 'scrapbook';
}

export function getSavedLastDarkThemeId(): string {
  try {
    const saved = localStorage.getItem(LAST_DARK_THEME_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  return 'midnight';
}

export function rememberThemePairPreference(
  theme: Pick<AppThemeDefinition, 'id' | 'isDark'>
): void {
  if (!theme?.id) return;
  try {
    localStorage.setItem(theme.isDark ? LAST_DARK_THEME_KEY : LAST_LIGHT_THEME_KEY, theme.id);
  } catch {
    // ignore
  }
}

/**
 * Toggles cleanly between the user's remembered Light and Dark themes.
 * Example: Matcha (Light) -> Obsidian (Dark) -> returns to Matcha (Light), never hardcoded Scrapbook.
 */
export function resolveToggledTheme(currentTheme: AppThemeDefinition): AppThemeDefinition {
  rememberThemePairPreference(currentTheme);
  if (currentTheme.isDark) {
    const targetId = getSavedLastLightThemeId();
    const resolved = resolveThemeById(targetId);
    if (!resolved.isDark) return resolved;
    return BUILT_IN_THEMES.find((t) => t.id === 'scrapbook') ?? BUILT_IN_THEMES[0];
  }
  const targetId = getSavedLastDarkThemeId();
  const resolved = resolveThemeById(targetId);
  if (resolved.isDark) return resolved;
  return BUILT_IN_THEMES.find((t) => t.id === 'midnight') ?? BUILT_IN_THEMES[8];
}

export function persistActiveThemeId(themeId: string): void {
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, themeId);
    const resolved = resolveThemeById(themeId);
    rememberThemePairPreference(resolved);
    if (themeId === 'light' || themeId === 'matcha' || themeId === 'midnight') {
      localStorage.setItem('pathflow_mood_theme_v1', themeId);
    }
  } catch {
    // ignore
  }
}

function parseHexRgb(hexColor: string): [number, number, number] | null {
  const clean = (hexColor || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(hexColor: string): number {
  const rgb = parseHexRgb(hexColor);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((v) => v / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Exact WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function getContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function hexToRgba(hexColor: string, alpha: number): string {
  const rgb = parseHexRgb(hexColor);
  if (!rgb) return `rgba(99, 102, 241, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export interface ReadableThemeResult {
  colors: AppThemeDefinition['colors'];
  textAdjusted: boolean;
  mutedAdjusted: boolean;
  originalTextContrast: number;
  resolvedTextContrast: number;
}

/**
 * Ensures text and muted foreground colors achieve >= 4.5:1 WCAG AA contrast
 * against BOTH bg and card surfaces. Auto-rescues low-contrast custom/legacy themes.
 */
export function ensureReadableThemeColors(
  colors: AppThemeDefinition['colors'],
  isDark: boolean
): ReadableThemeResult {
  const minTextContrast = (candidate: string) =>
    Math.min(getContrastRatio(candidate, colors.bg), getContrastRatio(candidate, colors.card));

  const originalTextContrast = minTextContrast(colors.text);
  let resolvedText = colors.text;
  let textAdjusted = false;

  if (originalTextContrast < 4.5) {
    const candidates = isDark
      ? ['#F8FAFC', '#FFFFFF', '#18181B', '#09090B']
      : ['#18181B', '#09090B', '#F8FAFC', '#FFFFFF'];
    let best = candidates[0];
    let bestScore = minTextContrast(best);
    for (const c of candidates.slice(1)) {
      const score = minTextContrast(c);
      if (score > bestScore) {
        best = c;
        bestScore = score;
      }
    }
    resolvedText = best;
    textAdjusted = true;
  }

  let resolvedMuted = colors.muted;
  let mutedAdjusted = false;
  if (minTextContrast(colors.muted) < 4.5) {
    const mutedCandidates = isDark
      ? ['#CBD5E1', '#E2E8F0', '#F8FAFC', '#3F3F46', '#18181B']
      : ['#52525B', '#3F3F46', '#18181B', '#E2E8F0', '#F8FAFC'];
    let bestMuted = mutedCandidates[0];
    let bestMutedScore = minTextContrast(bestMuted);
    for (const c of mutedCandidates.slice(1)) {
      const score = minTextContrast(c);
      if (score >= 4.5 && bestMutedScore < 4.5) {
        bestMuted = c;
        bestMutedScore = score;
      } else if (score > bestMutedScore && bestMutedScore < 4.5) {
        bestMuted = c;
        bestMutedScore = score;
      }
    }
    resolvedMuted = bestMuted;
    mutedAdjusted = true;
  }

  return {
    colors: {
      ...colors,
      text: resolvedText,
      muted: resolvedMuted,
    },
    textAdjusted,
    mutedAdjusted,
    originalTextContrast,
    resolvedTextContrast: minTextContrast(resolvedText),
  };
}

/**
 * Shared pattern background generator for both Live Preview and Document styling
 * so None (Trơn), Dots (Chấm), Grid (Lưới), and Aurora (Cực quang) are unmistakably distinct.
 */
export function getThemePatternStyle(
  pattern: ThemePatternId,
  isDark: boolean,
  accent: string,
  accentSoft: string
): { backgroundImage: string; backgroundSize?: string } {
  if (pattern === 'none') {
    return { backgroundImage: 'none' };
  }
  if (pattern === 'dots') {
    return {
      backgroundImage: `radial-gradient(${
        isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(120, 107, 93, 0.22)'
      } 1.25px, transparent 1.25px)`,
      backgroundSize: isDark ? '20px 20px' : '18px 18px',
    };
  }
  if (pattern === 'grid') {
    const lineA = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(120, 107, 93, 0.13)';
    const lineB = isDark ? 'rgba(139, 92, 246, 0.14)' : 'rgba(120, 107, 93, 0.13)';
    return {
      backgroundImage: `linear-gradient(to right, ${lineA} 1px, transparent 1px), linear-gradient(to bottom, ${lineB} 1px, transparent 1px)`,
      backgroundSize: isDark ? '26px 26px' : '24px 24px',
    };
  }
  // Vivid multi-lobe Aurora gradient (distinct from Trơn in both Light and Dark!)
  const primaryGlow = hexToRgba(accent, isDark ? 0.36 : 0.28);
  const secondaryGlow = isDark ? 'rgba(45, 212, 191, 0.26)' : 'rgba(14, 165, 233, 0.22)';
  const tertiaryGlow = isDark
    ? 'rgba(168, 85, 247, 0.24)'
    : hexToRgba(accentSoft || accent, 0.45);
  return {
    backgroundImage: [
      `radial-gradient(ellipse 75% 55% at 12% 8%, ${primaryGlow}, transparent 62%)`,
      `radial-gradient(ellipse 68% 52% at 88% 16%, ${secondaryGlow}, transparent 60%)`,
      `radial-gradient(ellipse 65% 48% at 52% 94%, ${tertiaryGlow}, transparent 64%)`,
    ].join(', '),
    backgroundSize: '100% 100%',
  };
}

/**
 * Computes WCAG-accessible foreground text color (#FFFFFF or #15100E) for any hex accent background.
 */
export function getReadableAccentTextColor(hexColor: string): '#FFFFFF' | '#15100E' {
  const contrastWhite = getContrastRatio('#FFFFFF', hexColor);
  return contrastWhite >= 4.5 ? '#FFFFFF' : '#15100E';
}

export function applyAppThemeToDocument(theme: AppThemeDefinition): void {
  if (typeof document === 'undefined') return;
  const readable = ensureReadableThemeColors(theme.colors, theme.isDark);
  const colors = readable.colors;
  const root = document.documentElement;
  root.classList.toggle('dark', theme.isDark);
  root.dataset.themeActive = '1';
  root.dataset.mood = theme.moodKey;
  root.dataset.themeId = theme.id;
  root.dataset.pattern = theme.pattern;
  root.dataset.cardStyle = theme.cardStyle;
  root.dataset.iconShape = theme.iconShape;
  root.dataset.fontStyle = theme.fontStyle;

  root.style.setProperty('--pf-bg', colors.bg);
  root.style.setProperty('--pf-sidebar', colors.sidebar);
  root.style.setProperty('--pf-card', colors.card);
  root.style.setProperty('--pf-border', colors.border);
  root.style.setProperty('--pf-accent', colors.accent);
  root.style.setProperty('--pf-on-accent', getReadableAccentTextColor(colors.accent));
  root.style.setProperty('--pf-accent-soft', colors.accentSoft);
  root.style.setProperty('--pf-text', colors.text);
  root.style.setProperty('--pf-muted', colors.muted);

  // Support built-in Anime wallpapers AND user-uploaded custom character wallpaper
  const customWallpaper = loadCustomWallpaperDataUrl();
  const effectiveWallpaper = customWallpaper || theme.backgroundImage || '';
  if (effectiveWallpaper) {
    const overlay =
      theme.backgroundOverlay ||
      (theme.isDark
        ? 'linear-gradient(135deg, rgba(10, 12, 22, 0.72), rgba(16, 20, 34, 0.80))'
        : 'linear-gradient(135deg, rgba(252, 249, 244, 0.72), rgba(255, 255, 255, 0.80))');
    root.dataset.hasWallpaper = '1';
    root.style.setProperty('--pf-wallpaper-bg', `${overlay}, url("${effectiveWallpaper}")`);
    root.style.setProperty('--pf-card-glass', hexToRgba(colors.card, theme.isDark ? 0.84 : 0.88));
    root.style.setProperty(
      '--pf-sidebar-glass',
      hexToRgba(colors.sidebar, theme.isDark ? 0.88 : 0.91)
    );
  } else {
    delete root.dataset.hasWallpaper;
    root.style.removeProperty('--pf-wallpaper-bg');
    root.style.removeProperty('--pf-card-glass');
    root.style.removeProperty('--pf-sidebar-glass');
  }
}

export function encodeThemeShareCode(theme: AppThemeDefinition): string {
  const compact = {
    n: theme.name,
    e: theme.emoji,
    d: theme.isDark ? 1 : 0,
    p: theme.pattern,
    c: theme.cardStyle,
    i: theme.iconShape,
    f: theme.fontStyle,
    m: theme.mascot,
    k: theme.colors,
  };
  try {
    const json = JSON.stringify(compact);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return `PF-THEME-${b64}`;
  } catch {
    return '';
  }
}

export function decodeThemeShareCode(raw: string): AppThemeDefinition | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('PF-THEME-')) return null;
  try {
    const b64 = trimmed.slice('PF-THEME-'.length);
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json) as {
      n?: string;
      e?: string;
      d?: number;
      p?: ThemePatternId;
      c?: ThemeCardStyleId;
      i?: ThemeIconShapeId;
      f?: ThemeFontStyleId;
      m?: ThemeMascotId;
      k?: AppThemeDefinition['colors'];
    };
    if (!parsed?.k?.bg || !parsed?.k?.card || !parsed?.k?.accent) return null;
    const isDark = Boolean(parsed.d);
    const readable = ensureReadableThemeColors(
      {
        bg: parsed.k.bg,
        sidebar: parsed.k.sidebar || parsed.k.bg,
        card: parsed.k.card,
        border: parsed.k.border || (isDark ? '#27272A' : '#E4E4E7'),
        accent: parsed.k.accent,
        accentSoft: parsed.k.accentSoft || (isDark ? '#1E1B4B' : '#EEF2FF'),
        text: parsed.k.text || (isDark ? '#F4F4F5' : '#18181B'),
        muted: parsed.k.muted || (isDark ? '#A1A1AA' : '#71717A'),
      },
      isDark
    );
    return {
      id: `custom_${Date.now()}`,
      name: (parsed.n || 'Theme cộng đồng').slice(0, 32),
      emoji: parsed.e || '🎨',
      category: 'custom',
      description: 'Theme tùy chỉnh nhập từ mã chia sẻ',
      isDark,
      isCustom: true,
      moodKey: 'custom',
      pattern: parsed.p || 'dots',
      cardStyle: parsed.c || 'washi',
      iconShape: parsed.i || 'bubbly',
      fontStyle: parsed.f || 'rounded',
      mascot: parsed.m || 'mochi-cat',
      colors: readable.colors,
    };
  } catch {
    return null;
  }
}
