import { getCloudAccessToken } from '../services/supabaseClient';

export type FunnelEventName =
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

export interface FunnelMetricsStore {
  counts: Record<FunnelEventName, number>;
  lastUpdatedAt: string;
}

const FUNNEL_STORAGE_KEY = 'pathflow_funnel_analytics_v1';
const SESSION_ID_KEY = 'pathflow_anon_session_v1';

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
 * Tracks a product event locally (instant Admin preview) AND dispatches a
 * non-blocking server telemetry beacon to POST /api/telemetry (Supabase PostgreSQL).
 */
export function trackFunnelEvent(
  event: FunnelEventName,
  metadata?: Record<string, unknown>
): FunnelMetricsStore {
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

  // Fire-and-forget server persistence in real browser runtime (skipped cleanly in Node tests)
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
          body: JSON.stringify({ event, sessionId, metadata }),
        });
      })
      .catch(() => {
        // Telemetry must never interrupt user experience
      });
  }

  return next;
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
