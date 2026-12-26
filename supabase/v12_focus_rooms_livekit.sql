-- PathFlow V12: Focus Rooms (Official Admin + User Public/Private Rooms) + LiveKit On-Demand support
-- Safe additive migration: creates ONLY public.focus_rooms + helper trigger + 1 read-only RPC.
-- Rollback:
--   BEGIN;
--   DROP FUNCTION IF EXISTS public.get_focus_room_by_code(TEXT);
--   DROP TABLE IF EXISTS public.focus_rooms;
--   DROP FUNCTION IF EXISTS public.enforce_focus_room_limit();
--   COMMIT;

BEGIN;

CREATE TABLE IF NOT EXISTS public.focus_rooms (
  code TEXT PRIMARY KEY CHECK (code ~ '^POD-[A-Z0-9]{4,16}$'),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  tagline TEXT NOT NULL DEFAULT '' CHECK (char_length(tagline) <= 140),
  vibe_id TEXT NOT NULL DEFAULT 'rain-cafe'
    CHECK (vibe_id IN ('rain-cafe', 'night-library', 'midnight-genz', 'ocean-morning', 'snow-cabin', 'zen-moon')),
  focus_minutes INTEGER NOT NULL DEFAULT 50 CHECK (focus_minutes BETWEEN 5 AND 180),
  break_minutes INTEGER NOT NULL DEFAULT 10 CHECK (break_minutes BETWEEN 1 AND 60),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  is_official BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  creator_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_focus_rooms_public_lobby
  ON public.focus_rooms (is_official DESC, sort_order ASC, created_at DESC)
  WHERE is_active = TRUE AND visibility = 'public';

CREATE INDEX IF NOT EXISTS idx_focus_rooms_creator_active
  ON public.focus_rooms (created_by)
  WHERE is_active = TRUE AND is_official = FALSE;

-- Enforce max 5 active rooms per regular user to prevent public lobby spam (Admins exempt)
CREATE OR REPLACE FUNCTION public.enforce_focus_room_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  active_count INTEGER;
BEGIN
  IF NEW.is_official = TRUE OR NEW.is_active = FALSE OR NEW.created_by IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO active_count
  FROM public.focus_rooms
  WHERE created_by = NEW.created_by
    AND is_active = TRUE
    AND is_official = FALSE
    AND code <> NEW.code;

  IF active_count >= 5 THEN
    RAISE EXCEPTION 'MAX_ACTIVE_ROOMS_REACHED: Mỗi tài khoản chỉ được mở tối đa 5 phòng học cùng lúc.'
      USING ERRCODE = 'P0001';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_focus_room_limit ON public.focus_rooms;
CREATE TRIGGER trg_enforce_focus_room_limit
  BEFORE INSERT OR UPDATE ON public.focus_rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_focus_room_limit();

ALTER TABLE public.focus_rooms ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.focus_rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.focus_rooms TO authenticated;

DROP POLICY IF EXISTS "Read public active or own focus rooms" ON public.focus_rooms;
CREATE POLICY "Read public active or own focus rooms"
  ON public.focus_rooms FOR SELECT
  USING (
    (is_active = TRUE AND visibility = 'public')
    OR auth.uid() = created_by
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Authenticated users create own focus rooms" ON public.focus_rooms;
CREATE POLICY "Authenticated users create own focus rooms"
  ON public.focus_rooms FOR INSERT
  WITH CHECK (
    (auth.uid() = created_by AND is_official = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Owners or admins update focus rooms" ON public.focus_rooms;
CREATE POLICY "Owners or admins update focus rooms"
  ON public.focus_rooms FOR UPDATE
  USING ((auth.uid() = created_by AND is_official = FALSE) OR public.is_admin())
  WITH CHECK ((auth.uid() = created_by AND is_official = FALSE) OR public.is_admin());

DROP POLICY IF EXISTS "Owners or admins delete focus rooms" ON public.focus_rooms;
CREATE POLICY "Owners or admins delete focus rooms"
  ON public.focus_rooms FOR DELETE
  USING ((auth.uid() = created_by AND is_official = FALSE) OR public.is_admin());

-- Read-only RPC to open a private room by exact invite code (never exposes private room listings)
CREATE OR REPLACE FUNCTION public.get_focus_room_by_code(p_code TEXT)
RETURNS TABLE (
  code TEXT,
  name TEXT,
  tagline TEXT,
  vibe_id TEXT,
  focus_minutes INTEGER,
  break_minutes INTEGER,
  visibility TEXT,
  is_official BOOLEAN,
  creator_name TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.code, r.name, r.tagline, r.vibe_id, r.focus_minutes, r.break_minutes,
         r.visibility, r.is_official, r.creator_name
  FROM public.focus_rooms r
  WHERE r.code = upper(trim(p_code))
    AND r.is_active = TRUE
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_focus_room_by_code(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_focus_room_by_code(TEXT) TO anon, authenticated;

-- Seed 6 official rooms spanning GenZ to Classic concepts
INSERT INTO public.focus_rooms (code, name, tagline, vibe_id, focus_minutes, break_minutes, visibility, is_official, is_active, sort_order, creator_name)
VALUES
  ('POD-GLIMMER01', 'Cà phê mưa', 'Quán nhỏ bên cửa sổ mưa rơi · Ấm áp, dễ vào guồng', 'rain-cafe', 50, 10, 'public', TRUE, TRUE, 1, 'PathFlow'),
  ('POD-NIGHTLIB', 'Thư viện cổ điển', 'Đèn bàn xanh cổ điển · Tĩnh lặng để học sâu & ôn thi', 'night-library', 50, 10, 'public', TRUE, TRUE, 2, 'PathFlow'),
  ('POD-MIDNIGHT05', 'Midnight Cram GenZ', 'Cày đêm năng lượng tím neon · Chạy deadline cực cháy', 'midnight-genz', 45, 10, 'public', TRUE, TRUE, 3, 'PathFlow'),
  ('POD-OCEAN03', 'Sáng bên biển', 'Bình minh dịu mắt & sóng vỗ nhịp 10s · Phiên ngắn gọn', 'ocean-morning', 25, 5, 'public', TRUE, TRUE, 4, 'PathFlow'),
  ('POD-SNOW04', 'Phòng tuyết', 'Nhà gỗ rừng thông tuyết rơi · Lò sưởi ấm áp', 'snow-cabin', 50, 10, 'public', TRUE, TRUE, 5, 'PathFlow'),
  ('POD-ZEN04', 'Thanh Nguyệt', 'Trúc mực thủy mặc cổ điển · Thiền định & ôn tập sâu', 'zen-moon', 90, 20, 'public', TRUE, TRUE, 6, 'PathFlow')
ON CONFLICT (code) DO NOTHING;

COMMIT;
