-- =====================================================================
-- PathFlow AI — V8 Investor & Production Database Migration
-- Chạy trong Supabase SQL Editor (sau schema.sql, admin_upgrade.sql, pro_plan_upgrade.sql).
-- An toàn tuyệt đối khi chạy lặp lại (idempotent).
-- =====================================================================

-- 1. Bảng study_packs chuẩn hóa (hỗ trợ đồng bộ đa thiết bị + Kho Bộ Ôn Thi Cộng Đồng UGC)
create table if not exists public.study_packs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  subject_tag text not null default 'Ôn thi đại học',
  source_name text not null default 'TaiLieu.pdf',
  source_hash text,
  source_text text not null default '',
  exam_date date,
  summary_bullets jsonb not null default '[]'::jsonb,
  key_terms jsonb not null default '[]'::jsonb,
  mindmap jsonb not null default '[]'::jsonb,
  flashcards jsonb not null default '[]'::jsonb,
  mcqs jsonb not null default '[]'::jsonb,
  chat_history jsonb not null default '[]'::jsonb,
  generated_by text not null default 'local', -- 'gemini' | 'local' | 'cache'
  is_public boolean not null default false,
  author_name text not null default 'Sinh viên PathFlow',
  clone_count integer not null default 0,
  upvotes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_packs_user_id on public.study_packs (user_id, updated_at desc);
create index if not exists idx_study_packs_public_trending
  on public.study_packs (is_public, clone_count desc, updated_at desc)
  where is_public = true;
create index if not exists idx_study_packs_source_hash on public.study_packs (source_hash);

drop trigger if exists trg_study_packs_updated_at on public.study_packs;
create trigger trg_study_packs_updated_at
  before update on public.study_packs
  for each row
  execute function public.handle_updated_at();

alter table public.study_packs enable row level security;
grant select on public.study_packs to anon, authenticated;
grant insert, update, delete on public.study_packs to authenticated;

drop policy if exists "Users read own or public study packs" on public.study_packs;
create policy "Users read own or public study packs"
  on public.study_packs for select
  using (is_public = true or auth.uid() = user_id);

drop policy if exists "Users insert own study packs" on public.study_packs;
create policy "Users insert own study packs"
  on public.study_packs for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own study packs" on public.study_packs;
create policy "Users update own study packs"
  on public.study_packs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own study packs" on public.study_packs;
create policy "Users delete own study packs"
  on public.study_packs for delete
  to authenticated
  using (auth.uid() = user_id);

-- Atomic RPC tăng lượt nhân bản cho Bộ Ôn Thi cộng đồng (tránh race condition & bypass RLS)
create or replace function public.increment_study_pack_clone(p_pack_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  update public.study_packs
  set clone_count = clone_count + 1
  where id = p_pack_id and is_public = true
  returning clone_count into v_next;
  return coalesce(v_next, 0);
end;
$$;
grant execute on function public.increment_study_pack_clone(text) to anon, authenticated;

-- 2. Bảng ai_response_cache (SHA-256 content hash — cắt 80%+ chi phí gọi Gemini API khi nhiều SV tải trùng slide)
-- Chỉ truy cập từ Server (service_role) để bảo vệ nội dung & kiểm soát chi phí.
create table if not exists public.ai_response_cache (
  content_hash text primary key,
  action text not null,
  model text not null,
  response_text text not null,
  hit_count integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '14 days')
);

create index if not exists idx_ai_cache_expires_at on public.ai_response_cache (expires_at);
alter table public.ai_response_cache enable row level security;
-- Không mở policy cho anon/authenticated — chỉ service_role ở Vercel Serverless đọc/ghi.

-- 3. Bảng guest_rate_limits (bền vững qua cold-start của Vercel Serverless, chỉ lưu SHA-256 hash IP ẩn danh)
create table if not exists public.guest_rate_limits (
  ip_hash text not null,
  usage_date date not null default current_date,
  request_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (ip_hash, usage_date)
);

alter table public.guest_rate_limits enable row level security;
-- Chỉ service_role đọc/ghi từ /api/ai.

-- 4. Bảng analytics_events (Đo lường Funnel, DAU/WAU/MAU & Retention chuẩn gọi vốn)
create table if not exists public.analytics_events (
  id bigserial primary key,
  event_name text not null,
  user_id uuid references auth.users (id) on delete set null,
  session_id text not null default '',
  user_mode text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_event_time on public.analytics_events (event_name, created_at desc);
create index if not exists idx_analytics_user_time on public.analytics_events (user_id, created_at desc);

alter table public.analytics_events enable row level security;
grant insert on public.analytics_events to anon, authenticated;
grant usage, select on sequence public.analytics_events_id_seq to anon, authenticated;

drop policy if exists "Anyone can log non-PII product events" on public.analytics_events;
create policy "Anyone can log non-PII product events"
  on public.analytics_events for insert
  to anon, authenticated
  with check (char_length(event_name) between 2 and 64);

drop policy if exists "Admins can view product analytics" on public.analytics_events;
create policy "Admins can view product analytics"
  on public.analytics_events for select
  to authenticated
  using (public.is_admin());

-- 5. RPC tổng hợp Investor Metrics trực tiếp trên PostgreSQL (chỉ Admin được gọi)
create or replace function public.get_investor_metrics()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_admin boolean;
  v_total_users integer;
  v_pro_users integer;
  v_dau integer;
  v_wau integer;
  v_total_packs integer;
  v_public_packs integer;
  v_cache_hits bigint;
  v_paid_revenue_vnd bigint;
  v_funnel jsonb;
begin
  select public.is_admin() into v_is_admin;
  if not coalesce(v_is_admin, false) then
    raise exception 'Forbidden: Admin access required';
  end if;

  select count(*) into v_total_users from public.user_workspaces;
  select count(*) into v_pro_users
    from public.user_workspaces
    where plan_tier = 'pro' and (plan_expires_at is null or plan_expires_at >= current_date);

  select count(distinct coalesce(user_id::text, session_id)) into v_dau
    from public.analytics_events
    where created_at >= now() - interval '24 hours';

  select count(distinct coalesce(user_id::text, session_id)) into v_wau
    from public.analytics_events
    where created_at >= now() - interval '7 days';

  select count(*) into v_total_packs from public.study_packs;
  select count(*) into v_public_packs from public.study_packs where is_public = true;
  select coalesce(sum(hit_count), 0) into v_cache_hits from public.ai_response_cache;
  select coalesce(sum(amount_vnd), 0) into v_paid_revenue_vnd
    from public.payment_orders where status = 'paid';

  select coalesce(jsonb_object_agg(event_name, cnt), '{}'::jsonb)
  into v_funnel
  from (
    select event_name, count(*) as cnt
    from public.analytics_events
    where created_at >= now() - interval '30 days'
    group by event_name
  ) sub;

  return jsonb_build_object(
    'totalUsers', v_total_users,
    'proUsers', v_pro_users,
    'dau', v_dau,
    'wau', v_wau,
    'totalStudyPacks', v_total_packs,
    'publicStudyPacks', v_public_packs,
    'aiCacheHits', v_cache_hits,
    'paidRevenueVnd', v_paid_revenue_vnd,
    'funnel30d', v_funnel,
    'generatedAt', now()
  );
end;
$$;
grant execute on function public.get_investor_metrics() to authenticated;

notify pgrst, 'reload schema';
