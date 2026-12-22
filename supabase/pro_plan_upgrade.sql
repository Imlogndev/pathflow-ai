-- =====================================================================
-- PathFlow AI — Nâng cấp Gói Free/Pro + Giới hạn Quota AI + Đơn VietQR
-- Chạy trong Supabase SQL Editor (sau admin_upgrade.sql). An toàn khi chạy lại.
-- =====================================================================

-- 1. Thêm cột gói cước & bộ đếm quota AI hằng ngày trên user_workspaces
alter table public.user_workspaces
  add column if not exists plan_tier text not null default 'free',
  add column if not exists plan_expires_at date,
  add column if not exists ai_usage_date date,
  add column if not exists ai_usage_count integer not null default 0;

-- 2. Bảo vệ cột plan_tier, plan_expires_at, role, is_banned & quota AI
-- Chỉ service_role hoặc Admin mới được sửa các cột quản trị; user tự sửa row của mình KHÔNG thể tự nâng gói hay reset quota AI
create or replace function public.protect_admin_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_is_admin boolean;
  caller_email text;
  jwt_role text;
begin
  jwt_role := coalesce(current_setting('request.jwt.claim.role', true), '');
  if jwt_role = 'service_role' then
    return new;
  end if;

  select email into caller_email from auth.users where id = auth.uid();
  -- Chỉ tự đảm bảo quyền Admin cho CHÍNH bản ghi của tài khoản admin mặc định (không ảnh hưởng khi Admin sửa user khác)
  if new.user_id = auth.uid() and lower(coalesce(caller_email, '')) = 'admin@users.pathflower.app' then
    new.role := 'admin';
    new.plan_tier := 'pro';
    return new;
  end if;

  select public.is_admin() into caller_is_admin;
  if not coalesce(caller_is_admin, false) then
    if tg_op = 'INSERT' then
      new.role := 'user';
      new.is_banned := false;
      new.plan_tier := 'free';
      new.plan_expires_at := null;
      new.ai_usage_count := 0;
    else
      new.role := old.role;
      new.is_banned := old.is_banned;
      new.plan_tier := old.plan_tier;
      new.plan_expires_at := old.plan_expires_at;
      -- Ngăn user thường tự giảm bộ đếm quota AI về 0 trong cùng một ngày
      if new.ai_usage_date is not distinct from old.ai_usage_date
         and coalesce(new.ai_usage_count, 0) < coalesce(old.ai_usage_count, 0) then
        new.ai_usage_count := old.ai_usage_count;
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- 3. Bảng lưu đơn thanh toán VietQR (sẵn sàng gắn Webhook SePay / PayOS)
create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_code text not null unique,
  plan_code text not null default 'pro-semester', -- 'pro-monthly' | 'pro-semester'
  amount_vnd integer not null,
  status text not null default 'pending', -- 'pending' | 'paid' | 'cancelled'
  provider text not null default 'vietqr',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

alter table public.payment_orders enable row level security;
grant select, insert on public.payment_orders to authenticated;

drop policy if exists "Users can view own orders" on public.payment_orders;
create policy "Users can view own orders"
  on public.payment_orders for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can create own orders" on public.payment_orders;
create policy "Users can create own orders"
  on public.payment_orders for insert
  with check (auth.uid() = user_id);

notify pgrst, 'reload schema';
