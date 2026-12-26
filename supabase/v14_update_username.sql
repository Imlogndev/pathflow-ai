-- ============================================================================
-- PathFlow AI — V14 Change @username (Nickname / Handle) + Link-in-Bio Sync
-- Additive migration ONLY (does not alter existing columns or RLS policies)
--
-- ROLLBACK (safe, zero impact on existing user data):
--   BEGIN;
--   DROP FUNCTION IF EXISTS public.update_my_username(TEXT);
--   DROP INDEX IF EXISTS public.idx_public_profiles_username_lower;
--   DROP INDEX IF EXISTS public.idx_user_workspaces_username_lower;
--   COMMIT;
-- ============================================================================

BEGIN;

-- 1. Case-insensitive unique indexes across both user_workspaces and public_profiles
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_workspaces_username_lower
  ON public.user_workspaces (lower(username))
  WHERE trim(username) <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_public_profiles_username_lower
  ON public.public_profiles (lower(username));

-- 2. Atomic RPC allowing authenticated users to update only their own @username
CREATE OR REPLACE FUNCTION public.update_my_username(p_new_username TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean TEXT;
  v_current TEXT;
  v_updated_at TIMESTAMPTZ;
  v_reserved CONSTANT TEXT[] := ARRAY[
    'admin', 'support', 'pathflow', 'api', 'auth', 'login', 'register',
    'terms', 'privacy', 'delete-account', 'share', 'pack', 'guest',
    'khach_trai_nghiem'
  ];
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'AUTH_REQUIRED',
      'error', 'Vui lòng đăng nhập để đặt hoặc đổi tên @ riêng.'
    );
  END IF;

  -- Normalize lowercase and strip leading @ if provided
  v_clean := lower(trim(regexp_replace(coalesce(p_new_username, ''), '^@+', '')));

  IF char_length(v_clean) < 3 OR char_length(v_clean) > 24 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_LENGTH',
      'error', 'Tên @ cần từ 3 đến 24 ký tự.'
    );
  END IF;

  IF v_clean !~ '^[a-z0-9][a-z0-9_.]{2,23}$'
     OR position('..' in v_clean) > 0
     OR right(v_clean, 1) = '.' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'INVALID_FORMAT',
      'error', 'Chỉ dùng chữ thường a-z, số 0-9, dấu "_" hoặc "." (bắt đầu bằng chữ/số, không có ".." và không kết thúc bằng ".").'
    );
  END IF;

  IF v_clean = ANY(v_reserved) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'RESERVED',
      'error', 'Tên @ này thuộc hệ thống PathFlow, vui lòng chọn tên khác.'
    );
  END IF;

  -- Lock caller's workspace row
  SELECT username, updated_at
    INTO v_current, v_updated_at
  FROM public.user_workspaces
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'WORKSPACE_NOT_FOUND',
      'error', 'Không tìm thấy hồ sơ tài khoản trên máy chủ.'
    );
  END IF;

  IF lower(trim(coalesce(v_current, ''))) = v_clean THEN
    RETURN jsonb_build_object(
      'ok', true,
      'username', v_clean,
      'unchanged', true,
      'updated_at', v_updated_at
    );
  END IF;

  -- Check case-insensitive uniqueness across both tables
  IF EXISTS (
    SELECT 1 FROM public.user_workspaces
    WHERE lower(username) = v_clean AND user_id <> v_uid
  ) OR EXISTS (
    SELECT 1 FROM public.public_profiles
    WHERE lower(username) = v_clean AND user_id <> v_uid
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'USERNAME_TAKEN',
      'error', 'Tên @ này đã có người sử dụng. Vui lòng chọn tên khác.'
    );
  END IF;

  -- Atomic update (protect_admin_columns trigger preserves role/plan_tier)
  UPDATE public.user_workspaces
  SET username = v_clean,
      updated_at = now()
  WHERE user_id = v_uid
  RETURNING updated_at INTO v_updated_at;

  UPDATE public.public_profiles
  SET username = v_clean,
      payload = CASE
        WHEN jsonb_typeof(payload) = 'object'
          THEN jsonb_set(payload, '{username}', to_jsonb(v_clean), true)
        ELSE payload
      END,
      updated_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'username', v_clean,
    'unchanged', false,
    'updated_at', v_updated_at
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'USERNAME_TAKEN',
      'error', 'Tên @ này vừa có người khác chọn. Vui lòng thử tên khác.'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.update_my_username(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_username(TEXT) TO authenticated;

COMMIT;
