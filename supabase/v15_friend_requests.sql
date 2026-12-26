-- ============================================================================
-- PathFlow AI — V15 Two-Way Friend Requests & Safe User Lookup RPCs
-- Additive migration ONLY (does not alter existing tables or RLS policies)
--
-- ROLLBACK (safe, zero impact on existing tables):
--   BEGIN;
--   DROP FUNCTION IF EXISTS public.list_my_friend_connections();
--   DROP FUNCTION IF EXISTS public.find_user_by_username(TEXT);
--   DROP TABLE IF EXISTS public.friend_requests CASCADE;
--   DROP FUNCTION IF EXISTS public.guard_friend_request_update();
--   COMMIT;
-- ============================================================================

BEGIN;

-- 1. Two-way friend requests table
CREATE TABLE IF NOT EXISTS public.friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  addressee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT friend_requests_no_self CHECK (requester_id <> addressee_id)
);

-- Prevent duplicate or reverse-direction requests between the same pair
CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_unique_pair
  ON public.friend_requests (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));

-- Indexes for fast incoming pending requests (Notification Bell) & friend lists
CREATE INDEX IF NOT EXISTS idx_friend_requests_addressee_status
  ON public.friend_requests (addressee_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_requests_requester_status
  ON public.friend_requests (requester_id, status, created_at DESC);

-- Guard trigger: prevent tampering with requester_id / addressee_id on UPDATE & keep updated_at fresh
CREATE OR REPLACE FUNCTION public.guard_friend_request_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.requester_id IS DISTINCT FROM OLD.requester_id
     OR NEW.addressee_id IS DISTINCT FROM OLD.addressee_id THEN
    RAISE EXCEPTION 'Cannot change requester_id or addressee_id of a friend request';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_friend_request_update ON public.friend_requests;
CREATE TRIGGER trg_guard_friend_request_update
  BEFORE UPDATE ON public.friend_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_friend_request_update();

-- 2. Strict RLS + least-privilege GRANTs (anon has zero access)
ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.friend_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friend_requests TO authenticated;

DROP POLICY IF EXISTS "Users can view own friend requests" ON public.friend_requests;
CREATE POLICY "Users can view own friend requests"
  ON public.friend_requests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

DROP POLICY IF EXISTS "Requester can create pending friend request" ON public.friend_requests;
CREATE POLICY "Requester can create pending friend request"
  ON public.friend_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = requester_id
    AND requester_id <> addressee_id
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "Addressee can accept or decline pending request" ON public.friend_requests;
CREATE POLICY "Addressee can accept or decline pending request"
  ON public.friend_requests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = addressee_id AND status = 'pending')
  WITH CHECK (auth.uid() = addressee_id AND status IN ('accepted', 'declined'));

DROP POLICY IF EXISTS "Participants can delete friend request or unfriend" ON public.friend_requests;
CREATE POLICY "Participants can delete friend request or unfriend"
  ON public.friend_requests
  FOR DELETE
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = addressee_id);

-- 3. Safe lookup RPC by @username (authenticated only, NEVER exposes email/phone/data)
CREATE OR REPLACE FUNCTION public.find_user_by_username(p_username TEXT)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  display_name TEXT,
  avatar_color TEXT,
  avatar_url TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_clean TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  v_clean := lower(trim(regexp_replace(coalesce(p_username, ''), '^@+', '')));
  IF char_length(v_clean) < 2 OR char_length(v_clean) > 32 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    w.user_id,
    w.username,
    w.display_name,
    w.avatar_color,
    CASE
      WHEN coalesce(w.data->'profile'->>'avatarUrl', '') LIKE 'data:image/%'
        THEN w.data->'profile'->>'avatarUrl'
      ELSE NULL
    END AS avatar_url
  FROM public.user_workspaces w
  WHERE lower(w.username) = v_clean
    AND w.is_banned = false
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.find_user_by_username(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_user_by_username(TEXT) TO authenticated;

-- 4. Safe list RPC for caller's own friend connections & pending requests (never opens user_workspaces SELECT)
CREATE OR REPLACE FUNCTION public.list_my_friend_connections()
RETURNS TABLE (
  request_id UUID,
  peer_user_id UUID,
  peer_username TEXT,
  peer_display_name TEXT,
  peer_avatar_color TEXT,
  peer_avatar_url TEXT,
  direction TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    fr.id AS request_id,
    CASE WHEN fr.requester_id = v_uid THEN fr.addressee_id ELSE fr.requester_id END AS peer_user_id,
    coalesce(w.username, 'user') AS peer_username,
    coalesce(w.display_name, w.username, 'Thành viên') AS peer_display_name,
    coalesce(w.avatar_color, 'indigo') AS peer_avatar_color,
    CASE
      WHEN coalesce(w.data->'profile'->>'avatarUrl', '') LIKE 'data:image/%'
        THEN w.data->'profile'->>'avatarUrl'
      ELSE NULL
    END AS peer_avatar_url,
    CASE WHEN fr.requester_id = v_uid THEN 'outgoing' ELSE 'incoming' END AS direction,
    fr.status,
    fr.created_at,
    fr.updated_at
  FROM public.friend_requests fr
  JOIN public.user_workspaces w
    ON w.user_id = CASE WHEN fr.requester_id = v_uid THEN fr.addressee_id ELSE fr.requester_id END
  WHERE (fr.requester_id = v_uid OR fr.addressee_id = v_uid)
    AND fr.status IN ('pending', 'accepted')
  ORDER BY fr.created_at DESC
  LIMIT 200;
END;
$$;

REVOKE ALL ON FUNCTION public.list_my_friend_connections() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_friend_connections() TO authenticated;

COMMIT;
