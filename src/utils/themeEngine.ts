export type BuiltInThemeId =
  | 'light'
  | 'scrapbook'
  | 'matcha'
  | 'sakura'
  | 'midnight'
  | 'cyber-neon';

export type ThemePatternId = 'none' | 'dots' | 'grid' | 'aurora';
export type ThemeCardStyleId = 'clean' | 'washi' | 'glass';

export interface AppThemeDefinition {
  id: string;
  name: string;
  emoji: string;
  description: string;
  isDark: boolean;
  isCustom?: boolean;
  moodKey: BuiltInThemeId | 'custom';
  pattern: ThemePatternId;
  cardStyle: ThemeCardStyleId;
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
    description: 'Giấy kem ấm áp, chấm bi sổ tay & thẻ washi tape pastel siêu cuốn',
    isDark: false,
    moodKey: 'scrapbook',
    pattern: 'dots',
    cardStyle: 'washi',
    colors: {
      bg: '#FAF5EB',
      sidebar: '#F5EFE2',
      card: '#FFFDF8',
      border: '#E6DACA',
      accent: '#E07A5F',
      accentSoft: '#FDEEE8',
      text: '#2B241D',
      muted: '#786B5D',
    },
  },
  {
    id: 'light',
    name: 'Sáng Tối Giản',
    emoji: '☀️',
    description: 'Trắng tinh gọn chuẩn Linear/Apple, tập trung cao độ',
    isDark: false,
    moodKey: 'light',
    pattern: 'none',
    cardStyle: 'clean',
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
    id: 'matcha',
    name: 'Matcha Dịu Mắt',
    emoji: '🍵',
    description: 'Xanh trà dịu mắt giảm ánh sáng xanh khi học bài lâu',
    isDark: false,
    moodKey: 'matcha',
    pattern: 'aurora',
    cardStyle: 'clean',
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
    id: 'sakura',
    name: 'Sakura Kem',
    emoji: '🌸',
    description: 'Hồng phấn nhẹ nhàng, dễ thương chuẩn vibe GenZ học bài',
    isDark: false,
    moodKey: 'sakura',
    pattern: 'dots',
    cardStyle: 'washi',
    colors: {
      bg: '#FDF2F6',
      sidebar: '#FBE8F0',
      card: '#FFFBFD',
      border: '#F3D1DF',
      accent: '#DB4B7D',
      accentSoft: '#FCE7F0',
      text: '#321824',
      muted: '#86576B',
    },
  },
  {
    id: 'midnight',
    name: 'Đêm Tối Focus',
    emoji: '🌌',
    description: 'Nền tối Obsidian dịu sâu, lý tưởng cày bài ban đêm',
    isDark: true,
    moodKey: 'midnight',
    pattern: 'aurora',
    cardStyle: 'glass',
    colors: {
      bg: '#09090B',
      sidebar: '#111115',
      card: '#18181B',
      border: '#27272A',
      accent: '#6366F1',
      accentSoft: '#1E1B4B',
      text: '#F4F4F5',
      muted: '#A1A1AA',
    },
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    emoji: '🔮',
    description: 'Không gian phòng học đêm tím-xanh neon đậm chất GenZ',
    isDark: true,
    moodKey: 'cyber-neon',
    pattern: 'grid',
    cardStyle: 'glass',
    colors: {
      bg: '#0B0F1A',
      sidebar: '#101625',
      card: '#141B2D',
      border: '#25314D',
      accent: '#8B5CF6',
      accentSoft: '#2E1065',
      text: '#F8FAFC',
      muted: '#94A3B8',
    },
  },
];

const ACTIVE_THEME_KEY = 'pathflow_active_theme_id_v2';
const CUSTOM_THEMES_KEY = 'pathflow_custom_themes_v1';

export function loadCustomThemes(): AppThemeDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AppThemeDefinition[];
    return Array.isArray(parsed) ? parsed.filter((t) => Boolean(t?.id && t?.colors?.bg)) : [];
  } catch {
    return [];
  }
}

export function saveCustomTheme(theme: AppThemeDefinition): AppThemeDefinition[] {
  const existing = loadCustomThemes();
  const normalized: AppThemeDefinition = {
    ...theme,
    isCustom: true,
    moodKey: 'custom',
  };
  const next = [normalized, ...existing.filter((t) => t.id !== normalized.id)].slice(0, 16);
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

export function applyAppThemeToDocument(theme: AppThemeDefinition): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme.isDark);
  root.dataset.mood = theme.moodKey;
  root.dataset.themeId = theme.id;
  root.dataset.pattern = theme.pattern;
  root.dataset.cardStyle = theme.cardStyle;

  root.style.setProperty('--pf-bg', theme.colors.bg);
  root.style.setProperty('--pf-sidebar', theme.colors.sidebar);
  root.style.setProperty('--pf-card', theme.colors.card);
  root.style.setProperty('--pf-border', theme.colors.border);
  root.style.setProperty('--pf-accent', theme.colors.accent);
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
      k?: AppThemeDefinition['colors'];
    };
    if (!parsed?.k?.bg || !parsed?.k?.card || !parsed?.k?.accent) return null;
    return {
      id: `custom_${Date.now()}`,
      name: (parsed.n || 'Theme cộng đồng').slice(0, 32),
      emoji: parsed.e || '🎨',
      description: 'Theme tùy chỉnh nhập từ mã chia sẻ',
      isDark: Boolean(parsed.d),
      isCustom: true,
      moodKey: 'custom',
      pattern: parsed.p || 'dots',
      cardStyle: parsed.c || 'washi',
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
