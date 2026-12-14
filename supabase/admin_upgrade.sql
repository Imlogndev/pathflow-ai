-- =====================================================================
-- PathFlow AI — Nâng cấp Admin + Hồ sơ liên hệ/MXH + Thông báo hệ thống
-- Copy dán vào Supabase SQL Editor -> bấm Run (an toàn khi chạy lại nhiều lần).
-- =====================================================================

-- 1. Cấp quyền API chuẩn cho bảng user_workspaces
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.user_workspaces to authenticated;

-- 2. Bổ sung cột quản trị & liên hệ trên user_workspaces
alter table public.user_workspaces
  add column if not exists username text not null default '',
  add column if not exists email text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists role text not null default 'user',
  add column if not exists is_banned boolean not null default false;

-- 3. Hàm kiểm tra quyền Admin an toàn (SECURITY DEFINER tránh đệ quy RLS)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.user_workspaces
    where user_id = auth.uid()
      and role = 'admin'
      and is_banned = false
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- 4. Cập nhật RLS cho user_workspaces: User quản lý dữ liệu mình, Admin xem/cập nhật/xoá được toàn bộ
drop policy if exists "Users can view own workspace" on public.user_workspaces;
create policy "Users can view own workspace"
  on public.user_workspaces for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can insert own workspace" on public.user_workspaces;
create policy "Users can insert own workspace"
  on public.user_workspaces for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace" on public.user_workspaces;
create policy "Users can update own workspace"
  on public.user_workspaces for update
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can delete own workspace" on public.user_workspaces;
create policy "Users can delete own workspace"
  on public.user_workspaces for delete
  using (auth.uid() = user_id or public.is_admin());

-- 5. Bảo vệ không cho user thường tự nâng quyền role = 'admin'
create or replace function public.protect_admin_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_is_admin boolean;
  caller_email text;
begin
  select email into caller_email from auth.users where id = auth.uid();
  -- Cho phép tự động nâng quyền admin cho chủ sở hữu hệ thống
  if lower(coalesce(caller_email, '')) in ('manh0984709045@gmail.com', 'admin@users.pathflower.app') then
    new.role := 'admin';
    return new;
  end if;

  select public.is_admin() into caller_is_admin;
  if not coalesce(caller_is_admin, false) then
    if tg_op = 'INSERT' then
      new.role := 'user';
      new.is_banned := false;
    else
      new.role := old.role;
      new.is_banned := old.is_banned;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_admin_columns on public.user_workspaces;
create trigger trg_protect_admin_columns
  before insert or update on public.user_workspaces
  for each row execute function public.protect_admin_columns();

-- 6. Tự động gán quyền admin cho tài khoản chủ sở hữu nếu đã tồn tại
update public.user_workspaces uw
set role = 'admin'
from auth.users au
where uw.user_id = au.id
  and lower(au.email) in ('manh0984709045@gmail.com', 'admin@users.pathflower.app');

-- 7. Bảng Thông báo toàn hệ thống (Admin đăng -> tất cả user đều thấy)
create table if not exists public.system_announcements (
  id text primary key default 'global',
  message text not null default '',
  level text not null default 'info',
  active boolean not null default false,
  updated_by text not null default '',
  updated_at timestamptz not null default now()
);

grant select on public.system_announcements to anon, authenticated;
grant insert, update, delete on public.system_announcements to authenticated;

alter table public.system_announcements enable row level security;

drop policy if exists "Everyone reads announcements" on public.system_announcements;
create policy "Everyone reads announcements"
  on public.system_announcements for select
  using (true);

drop policy if exists "Only admins manage announcements" on public.system_announcements;
create policy "Only admins manage announcements"
  on public.system_announcements for all
  using (public.is_admin())
  with check (public.is_admin());
