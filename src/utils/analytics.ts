import { getCloudAccessToken } from '../services/supabaseClient';
import { getTodayKey } from './date';

export type CoreFunnelEventName =
  | 'app_opened'
  | 'schedule_created'
  | 'first_task_completed'
  | 'pdf_uploaded'
  | 'flashcards_approved'
  | 'retained_d1'
  | 'retained_d7';

export type FunnelEventName =
  | CoreFunnelEventName
  | 'landing_view'
  | 'wizard_start'
  | 'wizard_complete'
  | 'auth_signup'
  | 'auto_schedule'
  | 'quick_command'
  | 'focus_complete'
  | 'upgrade_open'
  | 'study_pack_created'
  | 'study_pack_shared'
  | 'study_pack_published'
  | 'study_pack_cloned';

export const CORE_FUNNEL_EVENTS: CoreFunnelEventName[] = [
  'app_opened',
  'schedule_created',
  'first_task_completed',
  'pdf_uploaded',
  'flashcards_approved',
  'retained_d1',
  'retained_d7',
];

export const CORE_FUNNEL_STEPS_META: {
  key: CoreFunnelEventName;
  label: string;
  stage: string;
}[] = [
  { key: 'app_opened', label: 'Mở ứng dụng', stage: 'Acquisition' },
  { key: 'schedule_created', label: 'Tạo lịch đầu tiên', stage: 'Activation' },
  { key: 'first_task_completed', label: 'Hoàn thành việc đầu tiên', stage: 'Aha! Moment' },
  { key: 'pdf_uploaded', label: 'Tải file PDF', stage: 'AI Input' },
  { key: 'flashcards_approved', label: 'Duyệt & lưu Flashcard', stage: 'Core Value' },
  { key: 'retained_d1', label: 'Quay lại sau 1 ngày (D1)', stage: 'Retention D1' },
  { key: 'retained_d7', label: 'Quay lại sau 7 ngày (D7)', stage: 'Retention D7' },
];

export interface FunnelMetricsStore {
  counts: Record<FunnelEventName, number>;
  lastUpdatedAt: string;
}

export interface RetentionTrackingState {
  firstSeenDate: string; // YYYY-MM-DD
  emittedD1?: boolean;
  emittedD7?: boolean;
}

const FUNNEL_STORAGE_KEY = 'pathflow_funnel_analytics_v1';
const SESSION_ID_KEY = 'pathflow_anon_session_v1';
const OPT_OUT_KEY = 'pathflow_analytics_opt_out_v1';
const RETENTION_STATE_KEY = 'pathflow_retention_state_v1';
const ONE_TIME_FLAGS_KEY = 'pathflow_funnel_once_v1';
const SESSION_OPEN_FLAG = 'pathflow_app_opened_emitted_v1';

const ALLOWED_TECHNICAL_METADATA_KEYS = new Set([
  'viewport',
  'platform',
  'source',
  'days_since_first_seen',
  'card_count_bucket',
  'step_version',
]);

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_PATTERN = /\b0?\d{8,12}\b/;
const URL_PATTERN = /https?:\/\//i;

export const FUNNEL_STEPS_META: {
  key: FunnelEventName;
  label: string;
  stage: string;
}[] = [
  { key: 'landing_view', label: 'Xem Landing Page', stage: 'Acquisition' },
  { key: 'wizard_start', label: 'Mở Wizard 30s', stage: 'Activation' },
  { key: 'wizard_complete', label: 'Vào Guest Timeline', stage: 'Aha! Moment' },
  { key: 'study_pack_created', label: 'Tạo Bộ Ôn Thi AI', stage: 'Core AI' },
  { key: 'study_pack_shared', label: 'Chia sẻ link cả lớp', stage: 'Viral Loop' },
  { key: 'study_pack_published', label: 'Đăng Kho Cộng Đồng', stage: 'UGC Moat' },
  { key: 'study_pack_cloned', label: 'Nhận Bộ Ôn Thi Cộng Đồng', stage: 'Network' },
  { key: 'auth_signup', label: 'Đăng ký / Đăng nhập', stage: 'Conversion' },
  { key: 'auto_schedule', label: 'Tự xếp lịch khoa học', stage: 'Core Value' },
  { key: 'quick_command', label: 'Lệnh nhanh Ctrl+K', stage: 'Power User' },
  { key: 'focus_complete', label: 'Hoàn thành Focus', stage: 'Retention' },
  { key: 'upgrade_open', label: 'Mở bảng Nâng cấp Pro', stage: 'Monetization' },
];

export function createEmptyFunnelStore(): FunnelMetricsStore {
  return {
    counts: {
      app_opened: 0,
      schedule_created: 0,
      first_task_completed: 0,
      pdf_uploaded: 0,
      flashcards_approved: 0,
      retained_d1: 0,
      retained_d7: 0,
      landing_view: 0,
      wizard_start: 0,
      wizard_complete: 0,
      auth_signup: 0,
      auto_schedule: 0,
      quick_command: 0,
      focus_complete: 0,
      upgrade_open: 0,
      study_pack_created: 0,
      study_pack_shared: 0,
      study_pack_published: 0,
      study_pack_cloned: 0,
    },
    lastUpdatedAt: new Date().toISOString(),
  };
}

/**
 * Strict Zero-PII metadata sanitizer:
 * - Allowlist-only technical keys (`viewport`, `platform`, `source`, etc.)
 * - Drops all user-generated content, task names, PDF text, file names, notes, emails, phones.
 */
export function sanitizeAnalyticsMetadata(
  raw?: Record<string, unknown>
): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  if (!raw || typeof raw !== 'object') return safe;

  for (const [key, val] of Object.entries(raw)) {
    if (!ALLOWED_TECHNICAL_METADATA_KEYS.has(key)) continue;
    if (typeof val === 'boolean') {
      safe[key] = val;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      safe[key] = Math.round(val);
    } else if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || trimmed.length > 32) continue;
      if (
        EMAIL_PATTERN.test(trimmed) ||
        PHONE_PATTERN.test(trimmed) ||
        URL_PATTERN.test(trimmed)
      ) {
        continue;
      }
      safe[key] = trimmed;
    }
  }

  return safe;
}

export function detectViewportBucket(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

export function isAnalyticsOptedOut(): boolean {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAnalyticsOptOut(optedOut: boolean): void {
  try {
    if (optedOut) {
      localStorage.setItem(OPT_OUT_KEY, '1');
    } else {
      localStorage.removeItem(OPT_OUT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function getOrCreateAnonSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const created = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return 's_ephemeral';
  }
}

export function loadFunnelMetrics(): FunnelMetricsStore {
  try {
    const raw = localStorage.getItem(FUNNEL_STORAGE_KEY);
    if (!raw) return createEmptyFunnelStore();
    const parsed = JSON.parse(raw) as Partial<FunnelMetricsStore>;
    return {
      counts: {
        ...createEmptyFunnelStore().counts,
        ...(parsed.counts ?? {}),
      },
      lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
    };
  } catch {
    return createEmptyFunnelStore();
  }
}

/**
 * Pure D1 / D7 retention milestone evaluator.
 * Emits `retained_d1` once when >= 1 calendar day after `firstSeenDate`,
 * and `retained_d7` once when >= 7 calendar days after `firstSeenDate`.
 */
export function evaluateRetentionMilestones(
  state: RetentionTrackingState,
  todayKey: string
): {
  eventsToEmit: ('retained_d1' | 'retained_d7')[];
  nextState: RetentionTrackingState;
} {
  const firstMs = new Date(`${state.firstSeenDate}T00:00:00`).getTime();
  const todayMs = new Date(`${todayKey}T00:00:00`).getTime();
  const daysDiff =
    Number.isFinite(firstMs) && Number.isFinite(todayMs)
      ? Math.round((todayMs - firstMs) / 86_400_000)
      : 0;

  const eventsToEmit: ('retained_d1' | 'retained_d7')[] = [];
  let emittedD1 = Boolean(state.emittedD1);
  let emittedD7 = Boolean(state.emittedD7);

  if (daysDiff >= 1 && !emittedD1) {
    eventsToEmit.push('retained_d1');
    emittedD1 = true;
  }
  if (daysDiff >= 7 && !emittedD7) {
    eventsToEmit.push('retained_d7');
    emittedD7 = true;
  }

  return {
    eventsToEmit,
    nextState: {
      firstSeenDate: state.firstSeenDate,
      emittedD1,
      emittedD7,
    },
  };
}

/**
 * Tracks a product event locally (instant Admin preview) AND dispatches a
 * non-blocking anonymous telemetry beacon to POST /api/telemetry (Supabase `analytics_events`).
 * Immediately no-ops when the user has opted out.
 */
export function trackFunnelEvent(
  event: FunnelEventName,
  metadata?: Record<string, unknown>
): FunnelMetricsStore {
  if (isAnalyticsOptedOut()) {
    return loadFunnelMetrics();
  }

  const current = loadFunnelMetrics();
  const next: FunnelMetricsStore = {
    counts: {
      ...current.counts,
      [event]: (current.counts[event] ?? 0) + 1,
    },
    lastUpdatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(FUNNEL_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }

  const safeMetadata = sanitizeAnalyticsMetadata({
    viewport: detectViewportBucket(),
    ...metadata,
  });

  // Fire-and-forget anonymous server persistence in real browser runtime
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const sessionId = getOrCreateAnonSessionId();
    void getCloudAccessToken()
      .then((token) => {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        return fetch('/api/telemetry', {
          method: 'POST',
          headers,
          keepalive: true,
          body: JSON.stringify({
            event,
            sessionId,
            metadata: safeMetadata,
          }),
        });
      })
      .catch(() => {
        // Telemetry must never interrupt user experience
      });
  }

  return next;
}

/**
 * Emits a milestone event at most once per anonymous browser profile
 * (ideal for `schedule_created` and `first_task_completed`).
 */
export function trackFunnelOnce(
  event: FunnelEventName,
  metadata?: Record<string, unknown>
): void {
  if (isAnalyticsOptedOut()) return;
  try {
    const raw = localStorage.getItem(ONE_TIME_FLAGS_KEY);
    const flags = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    if (flags[event]) return;
    flags[event] = true;
    localStorage.setItem(ONE_TIME_FLAGS_KEY, JSON.stringify(flags));
  } catch {
    // proceed best-effort
  }
  trackFunnelEvent(event, metadata);
}

/**
 * Tracks `app_opened` once per browser session and evaluates `retained_d1` / `retained_d7`.
 */
export function trackAppOpenAndRetention(todayKey: string = getTodayKey()): void {
  if (isAnalyticsOptedOut()) return;

  try {
    if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem(SESSION_OPEN_FLAG)) {
      sessionStorage.setItem(SESSION_OPEN_FLAG, '1');
      trackFunnelEvent('app_opened', { viewport: detectViewportBucket() });
    }
  } catch {
    // ignore
  }

  try {
    const raw = localStorage.getItem(RETENTION_STATE_KEY);
    const state: RetentionTrackingState = raw
      ? (JSON.parse(raw) as RetentionTrackingState)
      : { firstSeenDate: todayKey, emittedD1: false, emittedD7: false };

    const { eventsToEmit, nextState } = evaluateRetentionMilestones(state, todayKey);
    localStorage.setItem(RETENTION_STATE_KEY, JSON.stringify(nextState));
    for (const ev of eventsToEmit) {
      trackFunnelEvent(ev, { viewport: detectViewportBucket() });
    }
  } catch {
    // ignore storage errors
  }
}

export function resetFunnelMetrics(): void {
  try {
    localStorage.removeItem(FUNNEL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function computeFunnelConversionRows(store: FunnelMetricsStore): {
  key: FunnelEventName;
  label: string;
  stage: string;
  count: number;
  percentOfMax: number;
}[] {
  const maxCount = Math.max(1, ...Object.values(store.counts));
  return FUNNEL_STEPS_META.map((step) => {
    const count = store.counts[step.key] ?? 0;
    return {
      ...step,
      count,
      percentOfMax: Math.round((count / maxCount) * 100),
    };
  });
}

export interface CoreProductFunnelRow {
  key: CoreFunnelEventName;
  label: string;
  stage: string;
  count: number;
  conversionFromTopPct: number;
  stepConversionPct: number;
  dropOffPct: number;
}

export function computeCoreProductFunnelRows(
  counts: Partial<Record<CoreFunnelEventName, number>>
): CoreProductFunnelRow[] {
  const topCount = Math.max(0, counts.app_opened ?? 0);
  return CORE_FUNNEL_STEPS_META.map((step, idx) => {
    const count = Math.max(0, counts[step.key] ?? 0);
    const prevCount =
      idx === 0 ? count : Math.max(0, counts[CORE_FUNNEL_STEPS_META[idx - 1].key] ?? 0);
    const conversionFromTopPct =
      topCount > 0 ? Math.min(100, Math.round((count / topCount) * 100)) : 0;
    const stepConversionPct =
      idx === 0
        ? count > 0
          ? 100
          : 0
        : prevCount > 0
        ? Math.min(100, Math.round((count / prevCount) * 100))
        : 0;
    const dropOffPct = idx === 0 ? 0 : Math.max(0, 100 - stepConversionPct);

    return {
      ...step,
      count,
      conversionFromTopPct,
      stepConversionPct,
      dropOffPct,
    };
  });
}
