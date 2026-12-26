export type ExternalVibeId = 'matcha' | 'sakura' | 'lofi-night';

export interface ExternalVibePalette {
  id: ExternalVibeId;
  emoji: string;
  label: string;
  shortLabel: string;
  isDark: boolean;
  bg: string;
  bgPattern: string;
  sectionAlt: string;
  navBg: string;
  card: string;
  cardMuted: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentHover: string;
  accentFg: string;
  accentSoft: string;
  warmAccent: string;
  darkPanel: string;
  darkPanelAlt: string;
  darkBorder: string;
  darkMuted: string;
  pillRing: string;
  ringColors: [string, string, string, string];
}

export const EXTERNAL_VIBE_STORAGE_KEY = 'pathflow_external_vibe_v1';

export const EXTERNAL_VIBES: Record<ExternalVibeId, ExternalVibePalette> = {
  matcha: {
    id: 'matcha',
    emoji: '🍵',
    label: 'Matcha',
    shortLabel: 'Matcha',
    isDark: false,
    bg: '#E7EFE2',
    bgPattern:
      'radial-gradient(circle at 14% 4%, rgba(47, 122, 80, 0.12), transparent 40%), radial-gradient(circle at 88% 12%, rgba(217, 119, 6, 0.09), transparent 36%), radial-gradient(rgba(22, 38, 29, 0.06) 1px, transparent 1px)',
    sectionAlt: '#DCE7D6',
    navBg: 'rgba(231, 239, 226, 0.88)',
    card: '#F6FAF2',
    cardMuted: '#EDF4E8',
    border: '#C7D9BF',
    text: '#16261D',
    muted: '#4A6151',
    accent: '#2F7A50',
    accentHover: '#24613F',
    accentFg: '#FFFFFF',
    accentSoft: '#DFEEE3',
    warmAccent: '#D97706',
    darkPanel: '#102119',
    darkPanelAlt: '#162B21',
    darkBorder: 'rgba(199, 217, 191, 0.20)',
    darkMuted: '#BDD0C2',
    pillRing: 'rgba(47, 122, 80, 0.25)',
    ringColors: ['#2F7A50', '#D97706', '#C2593E', '#4F8A6B'],
  },
  sakura: {
    id: 'sakura',
    emoji: '🌸',
    label: 'Sakura',
    shortLabel: 'Sakura',
    isDark: false,
    bg: '#FDF0F6',
    bgPattern:
      'radial-gradient(circle at 16% 6%, rgba(219, 39, 119, 0.11), transparent 40%), radial-gradient(circle at 86% 12%, rgba(244, 114, 182, 0.12), transparent 38%), radial-gradient(rgba(49, 23, 37, 0.05) 1px, transparent 1px)',
    sectionAlt: '#FBE4EE',
    navBg: 'rgba(253, 240, 246, 0.88)',
    card: '#FFFBFD',
    cardMuted: '#FDF2F7',
    border: '#F2CADC',
    text: '#311725',
    muted: '#704459',
    accent: '#BE2965',
    accentHover: '#9D1D52',
    accentFg: '#FFFFFF',
    accentSoft: '#FCE3EE',
    warmAccent: '#DB2777',
    darkPanel: '#2A1220',
    darkPanelAlt: '#3B1A2C',
    darkBorder: 'rgba(242, 202, 220, 0.22)',
    darkMuted: '#E5C3D4',
    pillRing: 'rgba(190, 41, 101, 0.25)',
    ringColors: ['#BE2965', '#D97706', '#EC4899', '#2F7A50'],
  },
  'lofi-night': {
    id: 'lofi-night',
    emoji: '🌙',
    label: 'Lo-Fi Đêm',
    shortLabel: 'Lo-Fi',
    isDark: true,
    bg: '#151320',
    bgPattern:
      'radial-gradient(circle at 18% 6%, rgba(245, 158, 11, 0.12), transparent 40%), radial-gradient(circle at 86% 14%, rgba(217, 119, 6, 0.10), transparent 36%), radial-gradient(rgba(246, 242, 234, 0.06) 1px, transparent 1px)',
    sectionAlt: '#1B1829',
    navBg: 'rgba(21, 19, 32, 0.88)',
    card: '#201D2E',
    cardMuted: '#272338',
    border: '#342F49',
    text: '#F6F2EA',
    muted: '#B9B2C8',
    accent: '#F59E0B',
    accentHover: '#D97706',
    accentFg: '#151320',
    accentSoft: '#2F261A',
    warmAccent: '#FBBF24',
    darkPanel: '#0F0D18',
    darkPanelAlt: '#181526',
    darkBorder: 'rgba(245, 158, 11, 0.24)',
    darkMuted: '#C7C0D6',
    pillRing: 'rgba(245, 158, 11, 0.30)',
    ringColors: ['#F59E0B', '#34D399', '#FB7185', '#60A5FA'],
  },
};

export const EXTERNAL_VIBE_LIST: ExternalVibePalette[] = [
  EXTERNAL_VIBES.matcha,
  EXTERNAL_VIBES.sakura,
  EXTERNAL_VIBES['lofi-night'],
];

export function loadExternalVibe(): ExternalVibeId {
  if (typeof window === 'undefined') return 'matcha';
  try {
    const saved = window.sessionStorage.getItem(EXTERNAL_VIBE_STORAGE_KEY);
    if (saved === 'matcha' || saved === 'sakura' || saved === 'lofi-night') {
      return saved;
    }
  } catch {
    // ignore storage access errors
  }
  return 'matcha';
}

export function saveExternalVibe(vibe: ExternalVibeId): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(EXTERNAL_VIBE_STORAGE_KEY, vibe);
  } catch {
    // ignore storage access errors
  }
}
