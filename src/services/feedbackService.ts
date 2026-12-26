import {
  getCloudAccessToken,
  isSupabaseConfigured,
  supabase,
} from './supabaseClient';
import {
  FeedbackStatus,
  FeedbackSubmitInput,
  FeedbackViewport,
  UserFeedbackRecord,
  validateAndSanitizeFeedback,
} from '../utils/feedbackValidation';

const LOCAL_FEEDBACK_KEY = 'pathflow_local_feedback_v1';

function detectViewport(): FeedbackViewport {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

function readLocalFeedback(): UserFeedbackRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_FEEDBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as UserFeedbackRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalFeedback(rows: UserFeedbackRecord[]): void {
  try {
    localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(rows.slice(0, 100)));
  } catch {
    // ignore storage quota errors
  }
}

export async function submitUserFeedback(
  input: FeedbackSubmitInput
): Promise<{ ok: boolean; error?: string; mode?: 'api' | 'cloud-direct' | 'local' }> {
  const viewport = input.viewport ?? detectViewport();
  const checked = validateAndSanitizeFeedback({
    category: input.category,
    mood: input.mood,
    message: input.message,
    contact: input.contact,
    pageTab: input.pageTab,
    viewport,
  });

  if (!checked.ok) {
    return { ok: false, error: checked.error };
  }

  const payload = {
    category: checked.data.category,
    mood: checked.data.mood,
    message: checked.data.message,
    contact: checked.data.contact,
    pageTab: checked.data.page_tab,
    viewport: checked.data.viewport,
  };

  // Offline / Local-only demo mode (no Supabase env configured)
  if (!isSupabaseConfigured) {
    const nowIso = new Date().toISOString();
    const record: UserFeedbackRecord = {
      id: `local-fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category: checked.data.category,
      mood: checked.data.mood,
      message: checked.data.message,
      contact: checked.data.contact,
      page_tab: checked.data.page_tab,
      viewport: checked.data.viewport,
      user_id: null,
      status: 'new',
      admin_note: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    writeLocalFeedback([record, ...readLocalFeedback()]);
    return { ok: true, mode: 'local' };
  }

  try {
    const token = await getCloudAccessToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    // When running `vite preview` locally without Vercel Functions, `/api/feedback` returns 404.
    // Fallback cleanly to Supabase INSERT (still strictly gated by RLS + CHECK constraints).
    if (response.status === 404 && supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      const uid = sessionData.session?.user?.id ?? null;
      const { error } = await supabase.from('user_feedback').insert({
        category: checked.data.category,
        mood: checked.data.mood,
        message: checked.data.message,
        contact: checked.data.contact,
        page_tab: checked.data.page_tab,
        viewport: checked.data.viewport,
        user_id: uid,
        status: 'new',
        admin_note: null,
      });
      if (error) {
        return {
          ok: false,
          error: 'Không thể gửi góp ý lúc này. Bạn vui lòng thử lại sau.',
        };
      }
      return { ok: true, mode: 'cloud-direct' };
    }

    const body = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    };
    if (!response.ok || !body.ok) {
      return {
        ok: false,
        error:
          body.error ||
          (response.status === 429
            ? 'Bạn gửi góp ý quá nhanh. Vui lòng thử lại sau ít phút.'
            : 'Không thể gửi góp ý lúc này. Bạn vui lòng thử lại sau.'),
      };
    }

    return { ok: true, mode: 'api' };
  } catch {
    return {
      ok: false,
      error: 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.',
    };
  }
}

export async function fetchAdminFeedbackList(
  statusFilter: FeedbackStatus | 'all' = 'all'
): Promise<{ ok: boolean; items: UserFeedbackRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const localRows = readLocalFeedback();
    const filtered =
      statusFilter === 'all'
        ? localRows
        : localRows.filter((item) => item.status === statusFilter);
    return { ok: true, items: filtered };
  }

  let query = supabase
    .from('user_feedback')
    .select(
      'id, category, mood, message, contact, page_tab, viewport, user_id, status, admin_note, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return {
      ok: false,
      items: [],
      error: 'Không tải được hộp thư góp ý (cần quyền Admin).',
    };
  }

  return { ok: true, items: (data ?? []) as UserFeedbackRecord[] };
}

export async function updateAdminFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  adminNote?: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    const updated = readLocalFeedback().map((row) =>
      row.id === id
        ? {
            ...row,
            status,
            admin_note: adminNote === undefined ? row.admin_note : adminNote,
            updated_at: new Date().toISOString(),
          }
        : row
    );
    writeLocalFeedback(updated);
    return { ok: true };
  }

  const patch: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (adminNote !== undefined) {
    patch.admin_note = adminNote ? adminNote.trim().slice(0, 500) : null;
  }

  const { error } = await supabase.from('user_feedback').update(patch).eq('id', id);
  if (error) {
    return { ok: false, error: 'Không cập nhật được trạng thái góp ý.' };
  }
  return { ok: true };
}

export async function deleteAdminFeedback(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    writeLocalFeedback(readLocalFeedback().filter((row) => row.id !== id));
    return { ok: true };
  }

  const { error } = await supabase.from('user_feedback').delete().eq('id', id);
  if (error) {
    return { ok: false, error: 'Không xóa được góp ý này.' };
  }
  return { ok: true };
}
