-- =====================================================================
-- PathFlow AI — Supabase Schema (Auth + PostgreSQL + Storage + RLS)
-- Hướng dẫn: Copy toàn bộ nội dung file này -> dán vào Supabase SQL Editor -> bấm Run.
-- =====================================================================

-- 1. Bảng lưu không gian làm việc riêng của từng tài khoản
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role_title text not null default 'Thành viên PathFlow',
  avatar_color text not null default 'indigo',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tự động cập nhật cột updated_at mỗi khi lưu
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_workspaces_updated_at on public.user_workspaces;
create trigger trg_user_workspaces_updated_at
  before update on public.user_workspaces
  for each row
  execute function public.handle_updated_at();

-- 2. Bật Row Level Security (RLS) & cấp quyền API cho người dùng đã đăng nhập
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.user_workspaces to authenticated;

alter table public.user_workspaces enable row level security;

drop policy if exists "Users can view own workspace" on public.user_workspaces;
create policy "Users can view own workspace"
  on public.user_workspaces
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own workspace" on public.user_workspaces;
create policy "Users can insert own workspace"
  on public.user_workspaces
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace" on public.user_workspaces;
create policy "Users can update own workspace"
  on public.user_workspaces
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own workspace" on public.user_workspaces;
create policy "Users can delete own workspace"
  on public.user_workspaces
  for delete
  using (auth.uid() = user_id);

-- 3. Tạo Storage Bucket lưu tài liệu học tập (PDF, ảnh, slide, file .md/.txt)
insert into storage.buckets (id, name, public, file_size_limit)
values ('study-resources', 'study-resources', true, 15728640) -- Giới hạn 15MB/file
on conflict (id) do nothing;

-- Chính sách Storage: Ai cũng đọc được link file đã upload, nhưng chỉ chủ sở hữu thư mục <user_id>/ mới được tải lên/xoá
drop policy if exists "Public read study resources" on storage.objects;
create policy "Public read study resources"
  on storage.objects
  for select
  using (bucket_id = 'study-resources');

drop policy if exists "Users upload own study resources" on storage.objects;
create policy "Users upload own study resources"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'study-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own study resources" on storage.objects;
create policy "Users delete own study resources"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'study-resources'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
