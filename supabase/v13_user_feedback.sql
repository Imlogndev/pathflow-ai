-- ============================================================================
-- PathFlow AI — V13 User Feedback & Admin Inbox
-- Additive migration ONLY (does not alter any existing tables or policies)
--
-- ROLLBACK (safe, zero impact on existing tables):
--   BEGIN;
--   DROP TABLE IF EXISTS public.user_feedback CASCADE;
--   COMMIT;
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.user_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('bug', 'feature', 'ux', 'other')),
  mood TEXT NOT NULL DEFAULT 'good' CHECK (mood IN ('love', 'good', 'confused', 'frustrated')),
  message TEXT NOT NULL CHECK (char_length(trim(message)) BETWEEN 5 AND 1000),
  contact TEXT CHECK (contact IS NULL OR char_length(contact) <= 120),
  page_tab TEXT NOT NULL DEFAULT 'unknown' CHECK (char_length(page_tab) <= 48),
  viewport TEXT NOT NULL DEFAULT 'desktop' CHECK (viewport IN ('mobile', 'desktop')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'resolved')),
  admin_note TEXT CHECK (admin_note IS NULL OR char_length(admin_note) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_feedback_status_created
  ON public.user_feedback (status, created_at DESC);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_feedback FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.user_feedback TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.user_feedback TO authenticated;

-- Controlled INSERT for guests (anon): cannot set user_id, admin_note, or non-'new' status
DROP POLICY IF EXISTS "Anon can submit new feedback" ON public.user_feedback;
CREATE POLICY "Anon can submit new feedback"
  ON public.user_feedback
  FOR INSERT
  TO anon
  WITH CHECK (
    user_id IS NULL
    AND status = 'new'
    AND admin_note IS NULL
  );

-- Controlled INSERT for logged-in users: user_id must be NULL or their own auth.uid()
DROP POLICY IF EXISTS "Authenticated users can submit own feedback" ON public.user_feedback;
CREATE POLICY "Authenticated users can submit own feedback"
  ON public.user_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND status = 'new'
    AND admin_note IS NULL
  );

-- Admin-only READ / UPDATE / DELETE (reuses existing public.is_admin())
DROP POLICY IF EXISTS "Admins can read all feedback" ON public.user_feedback;
CREATE POLICY "Admins can read all feedback"
  ON public.user_feedback
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update feedback status" ON public.user_feedback;
CREATE POLICY "Admins can update feedback status"
  ON public.user_feedback
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete feedback" ON public.user_feedback;
CREATE POLICY "Admins can delete feedback"
  ON public.user_feedback
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

COMMIT;
