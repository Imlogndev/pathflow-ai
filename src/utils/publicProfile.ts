import { AccentColor, AppData, PublicProfileSettings, Roadmap, UserAccount } from '../types';
import { FocusGardenTree, TreeSpeciesId } from './focusGarden';
import { CustomTreeConfig } from './treeCustomizer';
import { APP_CONFIG } from '../config/appConfig';

export interface PublicGardenTreeItem {
  id: string;
  species: TreeSpeciesId;
  minutes: number;
  customTree?: CustomTreeConfig;
}

export interface PublicRoadmapItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  color: AccentColor;
  targetDate?: string;
  totalLessons: number;
  completedLessons: number;
  milestones: {
    id: string;
    title: string;
    lessons: {
      id: string;
      title: string;
      estimatedMinutes: number;
    }[];
  }[];
}

export interface PublicProfileSnapshot {
  username: string;
  displayName: string;
  roleTitle: string;
  avatarColor: AccentColor;
  avatarUrl?: string;
  bio: string;
  showGarden: boolean;
  showStreak: boolean;
  showRoadmaps: boolean;
  streakDays: number;
  totalFocusMinutes: number;
  plantedTreesCount: number;
  customTree?: CustomTreeConfig;
  gardenTrees: PublicGardenTreeItem[];
  roadmaps: PublicRoadmapItem[];
  updatedAt: string;
}

const RESERVED_PATHS = new Set([
  'privacy',
  'terms',
  'delete-account',
  'api',
  'login',
  'register',
  'app',
  'admin',
]);

const LOCAL_PUBLIC_PROFILE_PREFIX = 'pathflow_public_profile_v1_';

export function getDefaultPublicProfileSettings(): PublicProfileSettings {
  return {
    enabled: false,
    bio: '',
    showGarden: true,
    showStreak: true,
    showRoadmaps: true,
    sharedRoadmapIds: [],
  };
}

export function normalizePublicHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 32);
}

export function extractPublicProfileUsername(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, '');
  if (!clean || clean === '/') return null;

  const atMatch = clean.match(/^\/@([a-zA-Z0-9._-]{2,32})$/);
  if (atMatch) {
    const handle = normalizePublicHandle(atMatch[1]);
    return handle && !RESERVED_PATHS.has(handle) ? handle : null;
  }

  const uMatch = clean.match(/^\/u\/([a-zA-Z0-9._-]{2,32})$/i);
  if (uMatch) {
    const handle = normalizePublicHandle(uMatch[1]);
    return handle && !RESERVED_PATHS.has(handle) ? handle : null;
  }

  return null;
}

export function buildPublicProfileUrl(username: string): string {
  const handle = normalizePublicHandle(username);
  return `${APP_CONFIG.appUrl}/@${encodeURIComponent(handle)}`;
}

/**
 * Strictly sanitizes user workspace data for Public Profile sharing.
 * NEVER exposes email, phone, passwordHash, apiKey, timelineBlocks, or private lesson notes.
 */
export function buildPublicProfilePayload(
  account: UserAccount,
  data: AppData,
  gardenTrees: FocusGardenTree[],
  customTree?: CustomTreeConfig
): PublicProfileSnapshot | null {
  const cfg = { ...getDefaultPublicProfileSettings(), ...(data.profile.publicProfile ?? {}) };
  if (!cfg.enabled) return null;

  const handle = normalizePublicHandle(account.username);
  if (!handle) return null;

  const sharedIdSet = new Set(
    Array.isArray(cfg.sharedRoadmapIds) && cfg.sharedRoadmapIds.length > 0
      ? cfg.sharedRoadmapIds
      : data.roadmaps.slice(0, 3).map((r) => r.id)
  );

  const sanitizedRoadmaps: PublicRoadmapItem[] = cfg.showRoadmaps
    ? data.roadmaps
        .filter((r) => sharedIdSet.has(r.id))
        .slice(0, 8)
        .map((rm) => {
          const totalLessons = rm.milestones.reduce((s, m) => s + m.lessons.length, 0);
          const completedLessons = rm.milestones.reduce(
            (s, m) => s + m.lessons.filter((l) => l.completed).length,
            0
          );
          return {
            id: rm.id,
            title: rm.title,
            subtitle: rm.description,
            category: rm.category,
            color: rm.color,
            targetDate: rm.targetDate,
            totalLessons,
            completedLessons,
            milestones: rm.milestones.map((ms) => ({
              id: ms.id,
              title: ms.title,
              lessons: ms.lessons.map((ls) => ({
                id: ls.id,
                title: ls.title,
                estimatedMinutes: ls.estimatedMinutes || 45,
              })),
            })),
          };
        })
    : [];

  const sanitizedTrees: PublicGardenTreeItem[] = cfg.showGarden
    ? gardenTrees.slice(0, 12).map((t) => ({
        id: t.id,
        species: t.species,
        minutes: t.minutes,
        customTree: t.customTree,
      }))
    : [];

  const totalFocusMinutes = gardenTrees.reduce((s, t) => s + (Number(t.minutes) || 0), 0);

  return {
    username: handle,
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    avatarColor: account.avatarColor,
    avatarUrl: account.avatarUrl,
    bio: (cfg.bio || '').trim().slice(0, 180),
    showGarden: cfg.showGarden,
    showStreak: cfg.showStreak,
    showRoadmaps: cfg.showRoadmaps,
    streakDays: cfg.showStreak ? data.rewards?.streakDays ?? 0 : 0,
    totalFocusMinutes: cfg.showStreak ? totalFocusMinutes : 0,
    plantedTreesCount: cfg.showGarden ? gardenTrees.length : 0,
    customTree: cfg.showGarden ? customTree : undefined,
    gardenTrees: sanitizedTrees,
    roadmaps: sanitizedRoadmaps,
    updatedAt: new Date().toISOString(),
  };
}

export function convertPublicRoadmapToWorkspaceRoadmap(item: PublicRoadmapItem): Roadmap {
  return {
    id: `rm_clone_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: item.title,
    description: item.subtitle || 'Nhân bản từ Hồ sơ công khai PathFlow',
    category: item.category || 'Học tập',
    color: item.color || 'indigo',
    targetDate: item.targetDate,
    createdAt: new Date().toISOString(),
    milestones: item.milestones.map((ms, mi) => ({
      id: `ms_c_${Date.now()}_${mi}`,
      title: ms.title,
      lessons: ms.lessons.map((ls, li) => ({
        id: `ls_c_${Date.now()}_${mi}_${li}`,
        title: ls.title,
        estimatedMinutes: ls.estimatedMinutes || 45,
        priority: 'medium' as const,
        completed: false,
      })),
    })),
  };
}

export function saveLocalPublicProfile(username: string, snapshot: PublicProfileSnapshot | null): void {
  const handle = normalizePublicHandle(username);
  if (!handle || typeof localStorage === 'undefined') return;
  try {
    if (!snapshot) {
      localStorage.removeItem(`${LOCAL_PUBLIC_PROFILE_PREFIX}${handle}`);
    } else {
      localStorage.setItem(`${LOCAL_PUBLIC_PROFILE_PREFIX}${handle}`, JSON.stringify(snapshot));
    }
  } catch {
    // ignore
  }
}

export function loadLocalPublicProfile(username: string): PublicProfileSnapshot | null {
  const handle = normalizePublicHandle(username);
  if (!handle || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_PUBLIC_PROFILE_PREFIX}${handle}`);
    return raw ? (JSON.parse(raw) as PublicProfileSnapshot) : null;
  } catch {
    return null;
  }
}
