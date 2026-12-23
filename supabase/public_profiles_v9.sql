-- =====================================================================
-- PathFlow AI — V9 Public Study Profile (/@username) with Strict RLS
-- Opt-in privacy: ONLY exposes explicitly sanitized public payloads when is_public = true.
-- NEVER exposes email, phone, private notes, or personal timeline blocks.
-- =====================================================================

create table if not exists public.public_profiles (
  username text primary key,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  is_public boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_public_profiles_is_public
  on public.public_profiles (is_public, updated_at desc)
  where is_public = true;

drop trigger if exists trg_public_profiles_updated_at on public.public_profiles;
create trigger trg_public_profiles_updated_at
  before update on public.public_profiles
  for each row
  execute function public.handle_updated_at();

alter table public.public_profiles enable row level security;
grant select on public.public_profiles to anon, authenticated;
grant insert, update, delete on public.public_profiles to authenticated;

drop policy if exists "Anyone can read enabled public profiles" on public.public_profiles;
create policy "Anyone can read enabled public profiles"
  on public.public_profiles for select
  to anon, authenticated
  using (is_public = true or (select auth.uid()) = user_id);

drop policy if exists "Users insert own public profile" on public.public_profiles;
create policy "Users insert own public profile"
  on public.public_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own public profile" on public.public_profiles;
create policy "Users update own public profile"
  on public.public_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own public profile" on public.public_profiles;
create policy "Users delete own public profile"
  on public.public_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
