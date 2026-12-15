-- Cloudflare D1 (SQLite) Analytics Schema for GKTest Academy / GK India Academy
-- Bind your D1 database as "DB" in Cloudflare Workers -> Settings -> Bindings

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL, -- 'page_view' | 'quiz_start' | 'quiz_attempt' | 'quiz_complete' | 'student_register'
  visitor_id TEXT NOT NULL,
  student_ref TEXT,         -- Anonymized reference ID (no passwords or private PII)
  student_label TEXT,       -- Display alias only (e.g. First name or Aspirant #1234)
  path TEXT,
  page_title TEXT,
  source TEXT DEFAULT 'Direct', -- 'Google' | 'Direct' | 'Social Media' | 'Referral'
  country TEXT DEFAULT 'Unknown',
  device TEXT DEFAULT 'Desktop', -- 'Desktop' | 'Mobile' | 'Tablet'
  subject TEXT,
  main_category TEXT,
  difficulty TEXT,
  question_id TEXT,
  is_correct INTEGER,
  score_delta INTEGER DEFAULT 0,
  answered_count INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_created_at ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_visitor ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_events_category ON analytics_events(main_category);

CREATE TABLE IF NOT EXISTS student_registry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_ref TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  target_exam TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_created_at ON student_registry(created_at);

CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  main_category TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  subject TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  age_group TEXT DEFAULT 'All Ages',
  education_level TEXT DEFAULT 'Competitive Exams',
  exam TEXT DEFAULT 'All Exams',
  question TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  explanation TEXT,
  source TEXT DEFAULT 'admin',
  generated_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hidden_questions (
  id TEXT PRIMARY KEY,
  hidden_at TEXT NOT NULL
);
