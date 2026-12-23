-- =====================================================================
-- PathFlow AI — V10 Co-op Duo Island (Đảo Chung 2 Người / Nhóm Thân)
-- Strict RLS: Chỉ thành viên trong member_ids mới xem/cập nhật Đảo Chung.
-- =====================================================================

create table if not exists public.duo_islands (
  code text primary key,
  name text not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  max_members integer not null default 2,
  member_ids text[] not null default '{}',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_duo_islands_members on public.duo_islands using gin (member_ids);

drop trigger if exists trg_duo_islands_updated_at on public.duo_islands;
create trigger trg_duo_islands_updated_at
  before update on public.duo_islands
  for each row
  execute function public.handle_updated_at();

alter table public.duo_islands enable row level security;
grant select, insert, update, delete on public.duo_islands to authenticated;

drop policy if exists "Members can view own duo islands" on public.duo_islands;
create policy "Members can view own duo islands"
  on public.duo_islands for select
  to authenticated
  using ((select auth.uid())::text = any(member_ids));

drop policy if exists "Users can create own duo islands" on public.duo_islands;
create policy "Users can create own duo islands"
  on public.duo_islands for insert
  to authenticated
  with check ((select auth.uid()) = owner_id and (select auth.uid())::text = any(member_ids));

drop policy if exists "Members can update own duo islands" on public.duo_islands;
create policy "Members can update own duo islands"
  on public.duo_islands for update
  to authenticated
  using ((select auth.uid())::text = any(member_ids))
  with check ((select auth.uid())::text = any(member_ids));

drop policy if exists "Owner can delete duo island" on public.duo_islands;
create policy "Owner can delete duo island"
  on public.duo_islands for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- Safe RPC for joining an island by invite code (validates auth.uid() & max_members)
create or replace function public.join_duo_island(p_code text, p_member_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid text;
  v_row public.duo_islands%rowtype;
  v_members jsonb;
  v_next_payload jsonb;
begin
  v_uid := (select auth.uid())::text;
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_row from public.duo_islands where code = upper(trim(p_code));
  if not found then
    raise exception 'Island not found';
  end if;

  if v_uid = any(v_row.member_ids) then
    return v_row.payload;
  end if;

  if coalesce(array_length(v_row.member_ids, 1), 0) >= v_row.max_members then
    raise exception 'Island is full';
  end if;

  v_members := coalesce(v_row.payload->'members', '[]'::jsonb) || jsonb_build_array(
    jsonb_build_object(
      'id', v_uid,
      'name', coalesce(nullif(trim(p_member_name), ''), 'Bạn học'),
      'joinedAt', now()
    )
  );
  v_next_payload := jsonb_set(v_row.payload, '{members}', v_members, true);
  v_next_payload := jsonb_set(v_next_payload, '{updatedAt}', to_jsonb(now()), true);

  update public.duo_islands
  set member_ids = array_append(v_row.member_ids, v_uid),
      payload = v_next_payload
  where code = v_row.code;

  return v_next_payload;
end;
$$;
grant execute on function public.join_duo_island(text, text) to authenticated;

notify pgrst, 'reload schema';
