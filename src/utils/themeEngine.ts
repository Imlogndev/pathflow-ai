export type BuiltInThemeId =
  | 'scrapbook'
  | 'peach'
  | 'lavender'
  | 'matcha'
  | 'anime-sakura'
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
      .map((t) => ({
        id: String(t.id),
        name: t.name || 'Theme tùy chỉnh',
        emoji: t.emoji || '🎨',
        category: 'custom' as const,
        description: t.description || 'Theme tự thiết kế cá nhân',
        isDark: Boolean(t.isDark),
        isCustom: true,
        moodKey: 'custom' as const,
        pattern: t.pattern || 'dots',
        cardStyle: t.cardStyle || 'washi',
        iconShape: t.iconShape || 'bubbly',
        fontStyle: t.fontStyle || 'rounded',
        mascot: t.mascot || 'mochi-cat',
        colors: {
          bg: t.colors!.bg,
          sidebar: t.colors!.sidebar || t.colors!.bg,
          card: t.colors!.card || (t.isDark ? '#18181B' : '#FFFFFF'),
          border: t.colors!.border || (t.isDark ? '#27272A' : '#E4E4E7'),
          accent: t.colors!.accent || '#6366F1',
          accentSoft: t.colors!.accentSoft || (t.isDark ? '#1E1B4B' : '#EEF2FF'),
          text: t.colors!.text || (t.isDark ? '#F4F4F5' : '#18181B'),
          muted: t.colors!.muted || (t.isDark ? '#94A3B8' : '#71717A'),
        },
      }));
  } catch {
    return [];
  }
}

export function saveCustomTheme(theme: AppThemeDefinition): AppThemeDefinition[] {
  const existing = loadCustomThemes();
  const normalized: AppThemeDefinition = {
    ...theme,
    category: 'custom',
    isCustom: true,
    moodKey: 'custom',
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

export function persistActiveThemeId(themeId: string): void {
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, themeId);
    if (themeId === 'light' || themeId === 'matcha' || themeId === 'midnight') {
      localStorage.setItem('pathflow_mood_theme_v1', themeId);
    }
  } catch {
    // ignore
  }
}

/**
 * Computes WCAG-accessible foreground text color (#FFFFFF or #15100E) for any hex accent background.
 */
export function getReadableAccentTextColor(hexColor: string): '#FFFFFF' | '#15100E' {
  const clean = (hexColor || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const contrastWhite = 1.05 / (lum + 0.05);
  return contrastWhite >= 4.5 ? '#FFFFFF' : '#15100E';
}

export function applyAppThemeToDocument(theme: AppThemeDefinition): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme.isDark);
  root.dataset.themeActive = '1';
  root.dataset.mood = theme.moodKey;
  root.dataset.themeId = theme.id;
  root.dataset.pattern = theme.pattern;
  root.dataset.cardStyle = theme.cardStyle;
  root.dataset.iconShape = theme.iconShape;
  root.dataset.fontStyle = theme.fontStyle;

  root.style.setProperty('--pf-bg', theme.colors.bg);
  root.style.setProperty('--pf-sidebar', theme.colors.sidebar);
  root.style.setProperty('--pf-card', theme.colors.card);
  root.style.setProperty('--pf-border', theme.colors.border);
  root.style.setProperty('--pf-accent', theme.colors.accent);
  root.style.setProperty('--pf-on-accent', getReadableAccentTextColor(theme.colors.accent));
  root.style.setProperty('--pf-accent-soft', theme.colors.accentSoft);
  root.style.setProperty('--pf-text', theme.colors.text);
  root.style.setProperty('--pf-muted', theme.colors.muted);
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
    return {
      id: `custom_${Date.now()}`,
      name: (parsed.n || 'Theme cộng đồng').slice(0, 32),
      emoji: parsed.e || '🎨',
      category: 'custom',
      description: 'Theme tùy chỉnh nhập từ mã chia sẻ',
      isDark: Boolean(parsed.d),
      isCustom: true,
      moodKey: 'custom',
      pattern: parsed.p || 'dots',
      cardStyle: parsed.c || 'washi',
      iconShape: parsed.i || 'bubbly',
      fontStyle: parsed.f || 'rounded',
      mascot: parsed.m || 'mochi-cat',
      colors: {
        bg: parsed.k.bg,
        sidebar: parsed.k.sidebar || parsed.k.bg,
        card: parsed.k.card,
        border: parsed.k.border || '#E4E4E7',
        accent: parsed.k.accent,
        accentSoft: parsed.k.accentSoft || '#EEF2FF',
        text: parsed.k.text || (parsed.d ? '#F4F4F5' : '#18181B'),
        muted: parsed.k.muted || (parsed.d ? '#A1A1AA' : '#71717A'),
      },
    };
  } catch {
    return null;
  }
}
