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
  updated_at TEXT NOT NULL,
  access_tier TEXT DEFAULT 'free',
  approval_status TEXT DEFAULT 'approved'
);

CREATE TABLE IF NOT EXISTS hidden_questions (
  id TEXT PRIMARY KEY,
  hidden_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portal_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  target_exam TEXT DEFAULT 'UPSC / State PSC',
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'student',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  billing_cycle TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  price_inr INTEGER NOT NULL,
  features_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_subscriptions (
  id TEXT PRIMARY KEY,
  student_email TEXT UNIQUE NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  plan_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  starts_at TEXT,
  expires_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT UNIQUE NOT NULL,
  student_email TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  payment_method TEXT DEFAULT 'razorpay_upi',
  order_signature TEXT NOT NULL,
  payment_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  verified_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_materials (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  topic TEXT,
  access_tier TEXT DEFAULT 'free',
  material_type TEXT DEFAULT 'notes',
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mock_tests (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  access_tier TEXT DEFAULT 'free',
  duration_minutes INTEGER DEFAULT 30,
  question_ids_json TEXT NOT NULL,
  is_pyq INTEGER DEFAULT 0,
  year_label TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS free_daily_usage (
  usage_key TEXT PRIMARY KEY,
  student_ref TEXT NOT NULL,
  usage_date TEXT NOT NULL,
  count INTEGER DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS portal_subjects (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  category_group TEXT DEFAULT 'Core Subjects',
  icon TEXT DEFAULT '📚',
  access_level TEXT DEFAULT 'free',
  status TEXT DEFAULT 'published',
  topics_json TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_questions_tier ON questions(access_tier, approval_status);
CREATE INDEX IF NOT EXISTS idx_sub_email ON student_subscriptions(student_email, status);
CREATE INDEX IF NOT EXISTS idx_tx_email ON payment_transactions(student_email, status);
