-- ============================================================
-- AutoFlow — Supabase Schema
-- Drop old tables first if re-running, then run this entire file
-- ============================================================

DROP TABLE IF EXISTS public.requests CASCADE;
DROP TABLE IF EXISTS public.request_counter CASCADE;

-- Requests table
CREATE TABLE public.requests (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id        TEXT UNIQUE NOT NULL,
  student_email     TEXT NOT NULL,
  student_name      TEXT NOT NULL,
  request_text      TEXT NOT NULL,
  summary           TEXT NOT NULL DEFAULT '',
  department        TEXT NOT NULL DEFAULT 'General',
  status            TEXT NOT NULL DEFAULT 'submitted'
                    CHECK (status IN ('submitted','escalated','solved','rejected')),
  remarks           TEXT DEFAULT '',
  admin_remarks     TEXT DEFAULT '',
  authority_remarks TEXT DEFAULT '',
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),
  user_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Counter table for sequential REQ IDs
CREATE TABLE public.request_counter (
  id      INTEGER PRIMARY KEY DEFAULT 1,
  counter INTEGER NOT NULL DEFAULT 0
);
INSERT INTO public.request_counter (id, counter) VALUES (1, 0)
ON CONFLICT (id) DO NOTHING;

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Atomic counter increment function (fixes race condition)
CREATE OR REPLACE FUNCTION increment_request_counter()
RETURNS INTEGER AS $$
DECLARE next_val INTEGER;
BEGIN
  UPDATE public.request_counter SET counter = counter + 1 WHERE id = 1
  RETURNING counter INTO next_val;
  RETURN next_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_counter ENABLE ROW LEVEL SECURITY;

-- Students can read their own requests
CREATE POLICY "students_read_own" ON public.requests
  FOR SELECT USING (auth.uid() = user_id);

-- Students can insert their own requests
CREATE POLICY "students_insert_own" ON public.requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Officials can read all requests
CREATE POLICY "officials_read_all" ON public.requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'role' = 'official'
    )
  );

-- Officials can update requests
CREATE POLICY "officials_update" ON public.requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM auth.users u
      WHERE u.id = auth.uid()
      AND u.raw_user_meta_data->>'role' = 'official'
    )
  );

-- Students can update their OWN requests (for resubmit)
CREATE POLICY "students_update_own" ON public.requests
  FOR UPDATE USING (auth.uid() = user_id);

-- Counter policies
CREATE POLICY "counter_read" ON public.request_counter
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "counter_update" ON public.request_counter
  FOR UPDATE USING (auth.uid() IS NOT NULL);

-- Enable realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.requests;
