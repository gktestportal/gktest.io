-- ==============================================================================
-- GKTEST ACADEMY - ASPIRANT STUDENT PORTAL DATABASE SCHEMA & RLS POLICIES
-- ==============================================================================
-- Run this script in Supabase SQL Editor after supabase/schema.sql and
-- supabase/rls-policies.sql.
-- Creates:
--   1. student_profiles
--   2. bookmarks
--   3. practice_attempts
--   4. daily_challenges
--   5. challenge_results
-- Plus indexes, unique constraints, auto-profile trigger on signup, and RLS.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. Table: student_profiles
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  target_exam TEXT NOT NULL DEFAULT 'UPSC Civil Services Examination',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_target_exam ON public.student_profiles(target_exam);
CREATE INDEX IF NOT EXISTS idx_student_profiles_created_at ON public.student_profiles(created_at DESC);

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create student_profiles row when a new non-admin user signs up
CREATE OR REPLACE FUNCTION public.handle_new_student_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
  v_exam TEXT;
BEGIN
  v_role := COALESCE(NEW.raw_app_meta_data ->> 'role', NEW.raw_user_meta_data ->> 'role', 'student');
  IF v_role IN ('admin', 'super_admin', 'editor') THEN
    RETURN NEW;
  END IF;

  v_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(NEW.email, 'Aspirant'), '@', 1));
  v_exam := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data ->> 'target_exam'), ''), 'UPSC Civil Services Examination');

  INSERT INTO public.student_profiles (id, full_name, email, target_exam)
  VALUES (NEW.id, v_name, NEW.email, v_exam)
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = COALESCE(EXCLUDED.email, public.student_profiles.email),
    target_exam = EXCLUDED.target_exam;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_student ON auth.users;
CREATE TRIGGER on_auth_user_created_student
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_student_user();

-- ------------------------------------------------------------------------------
-- 2. Table: bookmarks
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_bookmark UNIQUE (student_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_student_id ON public.bookmarks(student_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_question_id ON public.bookmarks(question_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_created_at ON public.bookmarks(created_at DESC);

-- ------------------------------------------------------------------------------
-- 3. Table: practice_attempts
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  selected_answer INTEGER NOT NULL CHECK (selected_answer >= 0 AND selected_answer <= 3),
  is_correct BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_practice_attempts_student_id ON public.practice_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_question_id ON public.practice_attempts(question_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_created_at ON public.practice_attempts(created_at DESC);

-- ------------------------------------------------------------------------------
-- 4. Table: daily_challenges
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  challenge_date DATE NOT NULL UNIQUE DEFAULT CURRENT_DATE,
  title TEXT NOT NULL DEFAULT '1-Minute Rapid Sprint',
  question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_challenges_date ON public.daily_challenges(challenge_date DESC);

-- ------------------------------------------------------------------------------
-- 5. Table: challenge_results
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.challenge_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.daily_challenges(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0),
  total_questions INTEGER NOT NULL CHECK (total_questions > 0),
  time_taken INTEGER NOT NULL DEFAULT 0 CHECK (time_taken >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_daily_challenge UNIQUE (student_id, challenge_id)
);

CREATE INDEX IF NOT EXISTS idx_challenge_results_student_id ON public.challenge_results(student_id);
CREATE INDEX IF NOT EXISTS idx_challenge_results_challenge_id ON public.challenge_results(challenge_id);
CREATE INDEX IF NOT EXISTS idx_challenge_results_created_at ON public.challenge_results(created_at DESC);

-- ------------------------------------------------------------------------------
-- 6. Seed Default Daily Challenge (using existing published question IDs)
-- ------------------------------------------------------------------------------
INSERT INTO public.daily_challenges (challenge_date, title, question_ids)
VALUES (
  CURRENT_DATE,
  'Daily Speed Challenge — Mixed GS Sprint',
  '["q-1", "q-2", "q-3", "q-4", "q-5"]'::jsonb
)
ON CONFLICT (challenge_date) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 7. Enable Row Level Security (RLS)
-- ------------------------------------------------------------------------------
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_results ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 8. RLS Policies: student_profiles
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can view own profile" ON public.student_profiles;
CREATE POLICY "Students can view own profile"
  ON public.student_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Students can insert own profile" ON public.student_profiles;
CREATE POLICY "Students can insert own profile"
  ON public.student_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Students can update own profile" ON public.student_profiles;
CREATE POLICY "Students can update own profile"
  ON public.student_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can manage all student profiles" ON public.student_profiles;
CREATE POLICY "Admins can manage all student profiles"
  ON public.student_profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 9. RLS Policies: bookmarks
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can view own bookmarks" ON public.bookmarks;
CREATE POLICY "Students can view own bookmarks"
  ON public.bookmarks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Students can insert own bookmarks" ON public.bookmarks;
CREATE POLICY "Students can insert own bookmarks"
  ON public.bookmarks
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students can delete own bookmarks" ON public.bookmarks;
CREATE POLICY "Students can delete own bookmarks"
  ON public.bookmarks
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id OR public.is_admin());

-- ------------------------------------------------------------------------------
-- 10. RLS Policies: practice_attempts
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can view own practice attempts" ON public.practice_attempts;
CREATE POLICY "Students can view own practice attempts"
  ON public.practice_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Students can insert own practice attempts" ON public.practice_attempts;
CREATE POLICY "Students can insert own practice attempts"
  ON public.practice_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- ------------------------------------------------------------------------------
-- 11. RLS Policies: daily_challenges
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can view daily challenges" ON public.daily_challenges;
CREATE POLICY "Authenticated users can view daily challenges"
  ON public.daily_challenges
  FOR SELECT
  TO public
  USING (TRUE);

DROP POLICY IF EXISTS "Only admins can manage daily challenges" ON public.daily_challenges;
CREATE POLICY "Only admins can manage daily challenges"
  ON public.daily_challenges
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 12. RLS Policies: challenge_results
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can view own challenge results" ON public.challenge_results;
CREATE POLICY "Students can view own challenge results"
  ON public.challenge_results
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS "Students can insert own challenge results" ON public.challenge_results;
CREATE POLICY "Students can insert own challenge results"
  ON public.challenge_results
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- ------------------------------------------------------------------------------
-- 13. Answer Key Protection Helper (Server-Side Answer Verification RPC)
-- ------------------------------------------------------------------------------
-- Allows authenticated students to verify answers and record attempts without
-- needing direct write access to questions.
CREATE OR REPLACE FUNCTION public.verify_and_record_attempt(
  p_question_id TEXT,
  p_selected_answer INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_q RECORD;
  v_is_correct BOOLEAN;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, correct_index, explanation, status
  INTO v_q
  FROM public.questions
  WHERE id = p_question_id AND status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question not found';
  END IF;

  v_is_correct := (p_selected_answer = v_q.correct_index);

  INSERT INTO public.practice_attempts (student_id, question_id, selected_answer, is_correct)
  VALUES (v_uid, p_question_id, p_selected_answer, v_is_correct);

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'correct_index', v_q.correct_index,
    'explanation', v_q.explanation
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_and_record_attempt(TEXT, INTEGER) TO authenticated;
