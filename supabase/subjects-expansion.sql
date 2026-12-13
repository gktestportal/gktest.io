-- ==============================================================================
-- GKTEST ACADEMY - 6 NEW SUBJECTS & CHAPTERS CMS EXPANSION
-- ==============================================================================
-- Additive, non-destructive migration. Preserves all existing tables & records.
-- Adds:
--   1. public.subjects (manageable from Admin Dashboard)
--   2. public.chapters (chapter-wise organization per subject)
--   3. Optional columns on public.topics & public.questions for notes, chapters,
--      question_type (MCQ / Practice Set / Mock Test / Previous Year Question),
--      and exam_tag.
-- ==============================================================================

-- 1. Table: subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT NOT NULL DEFAULT 'fa-book-open',
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subjects_slug ON public.subjects(slug);
CREATE INDEX IF NOT EXISTS idx_subjects_status ON public.subjects(status);

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON public.subjects;
CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Table: chapters
CREATE TABLE IF NOT EXISTS public.chapters (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  chapter_number INTEGER NOT NULL DEFAULT 1,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chapters_subject ON public.chapters(subject);
CREATE INDEX IF NOT EXISTS idx_chapters_status ON public.chapters(status);

DROP TRIGGER IF EXISTS trg_chapters_updated_at ON public.chapters;
CREATE TRIGGER trg_chapters_updated_at
  BEFORE UPDATE ON public.chapters
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Non-destructive extensions to existing topics & questions tables
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS chapter_id TEXT REFERENCES public.chapters(id) ON DELETE SET NULL;
ALTER TABLE public.topics ADD COLUMN IF NOT EXISTS notes_content TEXT DEFAULT '';

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS chapter TEXT DEFAULT '';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'MCQ';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS exam_tag TEXT DEFAULT 'All Exams';

-- 4. Enable RLS on new tables
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view published subjects" ON public.subjects;
CREATE POLICY "Public can view published subjects"
  ON public.subjects FOR SELECT TO public
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins have full access to subjects" ON public.subjects;
CREATE POLICY "Admins have full access to subjects"
  ON public.subjects FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can view published chapters" ON public.chapters;
CREATE POLICY "Public can view published chapters"
  ON public.chapters FOR SELECT TO public
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins have full access to chapters" ON public.chapters;
CREATE POLICY "Admins have full access to chapters"
  ON public.chapters FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. Seed the 6 New Subjects
INSERT INTO public.subjects (id, name, slug, icon, description, display_order, status)
VALUES
  ('subj-13', 'English Language & Literature', 'english-language-literature', 'fa-language', 'Complete English Grammar, Vocabulary, Comprehension, Literary Devices, and English & Indian Writing in English.', 13, 'published'),
  ('subj-14', 'Hindi Language & Literature', 'hindi-language-literature', 'fa-book-atlas', 'Complete Hindi Vyakaran (Sandhi, Samas, Ras, Chhand, Alankar) and Hindi Sahitya Ka Itihas from Adikal to Adhunik Kal.', 14, 'published'),
  ('subj-15', 'Odia Language & Literature', 'odia-language-literature', 'fa-feather-pointed', 'Complete Odia Byakarana, Rudhi, Lokabani, and Odia Sahitya from Sarala Das and Panchasakha to Modern Odia classics.', 15, 'published'),
  ('subj-16', 'Mathematics & Quantitative Aptitude', 'mathematics-quantitative-aptitude', 'fa-calculator', 'Arithmetic, Number System, Algebra, Geometry, Trigonometry, Mensuration, and Data Interpretation for SSC, Banking, and Railway.', 16, 'published'),
  ('subj-17', 'Public Administration', 'public-administration', 'fa-building-columns', 'Administrative Theories, Thinkers, Personnel & Financial Administration, Indian Governance, and E-Governance.', 17, 'published'),
  ('subj-18', 'Law & Legal Studies', 'law-legal-studies', 'fa-gavel', 'Constitutional Law, Jurisprudence, Bharatiya Nyaya Sanhita, Contract Act, Torts, Administrative & International Law.', 18, 'published')
ON CONFLICT (id) DO NOTHING;

-- 6. Seed Sample Authentic Questions for the 6 New Subjects
INSERT INTO public.questions (id, question, subject, options, correct_index, explanation, difficulty, question_type, exam_tag, status, created_at)
VALUES
  ('q-eng-1', 'Identify the figure of speech in the sentence: "The wind whispered secrets through the tall pines."', 'English Language & Literature', '["Simile", "Metaphor", "Personification", "Oxymoron"]'::jsonb, 2, 'Personification attributes human qualities (whispering secrets) to non-human entities (the wind).', 'Easy', 'MCQ', 'SSC CGL / Teaching', 'published', '2026-12-13'),
  ('q-hin-1', '"नीलकमल" शब्द में कौन-सा समास है?', 'Hindi Language & Literature', '["तत्पुरुष समास", "कर्मधारय समास", "द्वंद्व समास", "अव्ययीभाव समास"]'::jsonb, 1, 'नीला है जो कमल — यहाँ विशेषण-विशेष्य संबंध होने के कारण कर्मधारय समास है।', 'Easy', 'MCQ', 'State PSC / Teaching', 'published', '2026-12-13'),
  ('q-odia-1', 'ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ କିଏ ପରିଚିତ?', 'Odia Language & Literature', '["ଜଗନ୍ନାଥ ଦାସ", "ସାରଳା ଦାସ", "ବଳରାମ ଦାସ", "ଉପେନ୍ଦ୍ର ଭଞ୍ଜ"]'::jsonb, 1, 'ମହାକବି ସାରଳା ଦାସ ଓଡ଼ିଆ ମହାଭାରତର ରଚୟିତା ତଥା ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ ପରିଚିତ।', 'Easy', 'MCQ', 'OSSC / OPSC / OTET', 'published', '2026-12-13'),
  ('q-math-1', 'If the price of an article is increased by 25% and then decreased by 20%, what is the net percentage change?', 'Mathematics & Quantitative Aptitude', '["5% increase", "5% decrease", "No change (0%)", "2.5% increase"]'::jsonb, 2, 'Net change = +25 - 20 + (25 × -20)/100 = 5 - 5 = 0% (no change).', 'Easy', 'Previous Year Question', 'SSC CGL / RRB NTPC', 'published', '2026-12-13'),
  ('q-pub-1', 'Who authored the seminal essay "The Study of Administration" (1887), widely regarded as the founding text of Public Administration?', 'Public Administration', '["Max Weber", "Woodrow Wilson", "Frederick Taylor", "Luther Gulick"]'::jsonb, 1, 'Woodrow Wilson published "The Study of Administration" in the Political Science Quarterly in 1887, advocating the politics-administration dichotomy.', 'Medium', 'Previous Year Question', 'UPSC / State PSC', 'published', '2026-12-13'),
  ('q-law-1', 'Which legal maxim means "no one can be a judge in his own cause"?', 'Law & Legal Studies', '["Audi alteram partem", "Nemo judex in causa sua", "Ignorantia juris non excusat", "Ubi jus ibi remedium"]'::jsonb, 1, 'Nemo judex in causa sua is the rule against bias, one of the two foundational pillars of Natural Justice.', 'Medium', 'MCQ', 'UPSC / CLAT / Judiciary', 'published', '2026-12-13')
ON CONFLICT (id) DO NOTHING;
