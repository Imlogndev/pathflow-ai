export type FunnelEventName =
  | 'landing_view'
  | 'wizard_start'
  | 'wizard_complete'
  | 'auth_signup'
  | 'auto_schedule'
  | 'quick_command'
  | 'focus_complete'
  | 'upgrade_open';

export interface FunnelMetricsStore {
  counts: Record<FunnelEventName, number>;
  lastUpdatedAt: string;
}

const FUNNEL_STORAGE_KEY = 'pathflow_funnel_analytics_v1';

export const FUNNEL_STEPS_META: {
  key: FunnelEventName;
  label: string;
  stage: string;
}[] = [
  { key: 'landing_view', label: 'Xem Landing Page', stage: 'Acquisition' },
  { key: 'wizard_start', label: 'Mở Wizard 30s', stage: 'Activation' },
  { key: 'wizard_complete', label: 'Vào Guest Timeline', stage: 'Aha! Moment' },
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
    },
    lastUpdatedAt: new Date().toISOString(),
  };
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

export function trackFunnelEvent(event: FunnelEventName): FunnelMetricsStore {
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
