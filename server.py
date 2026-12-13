"""
GKTest Academy - Local Full-Stack Server with SQLite3 Database
Serves static files + real SQLite-backed Admin CMS, Auth, and Student Portal APIs.
Run: python server.py
"""
import hashlib
import hmac
import http.server
import json
import mimetypes
import os
import secrets
import sqlite3
import time
import urllib.parse
from datetime import date, datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
DB_PATH = ROOT_DIR / "data" / "gktest.db"
PORT = int(os.environ.get("PORT", "5500"))


def hash_password(password: str, salt: str | None = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, expected_hex = stored.split("$", 1)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120_000)
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'student',
                target_exam TEXT NOT NULL DEFAULT 'UPSC Civil Services Examination',
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS subjects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                slug TEXT UNIQUE NOT NULL,
                icon TEXT NOT NULL DEFAULT 'fa-book-open',
                description TEXT NOT NULL DEFAULT '',
                display_order INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chapters (
                id TEXT PRIMARY KEY,
                subject TEXT NOT NULL,
                title TEXT NOT NULL,
                chapter_number INTEGER NOT NULL DEFAULT 1,
                description TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS topics (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                slug TEXT UNIQUE NOT NULL,
                subject TEXT NOT NULL,
                description TEXT NOT NULL,
                notes_content TEXT DEFAULT '',
                questions_count INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS questions (
                id TEXT PRIMARY KEY,
                question TEXT NOT NULL,
                topic_id TEXT,
                chapter TEXT DEFAULT '',
                subject TEXT NOT NULL,
                options TEXT NOT NULL,
                correct_index INTEGER NOT NULL,
                explanation TEXT NOT NULL,
                difficulty TEXT NOT NULL DEFAULT 'Medium',
                question_type TEXT NOT NULL DEFAULT 'MCQ',
                exam_tag TEXT DEFAULT 'All Exams',
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS current_affairs (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                date TEXT NOT NULL,
                summary TEXT NOT NULL,
                content TEXT NOT NULL,
                tags TEXT NOT NULL DEFAULT '[]',
                image_url TEXT,
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS government_exams (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                agency TEXT NOT NULL,
                category TEXT NOT NULL,
                eligibility TEXT NOT NULL,
                total_vacancies TEXT NOT NULL,
                exam_dates TEXT NOT NULL,
                stages TEXT NOT NULL,
                syllabus_summary TEXT NOT NULL,
                notification_url TEXT,
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS study_materials (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                subject TEXT NOT NULL,
                file_type TEXT NOT NULL DEFAULT 'PDF Document',
                file_size TEXT NOT NULL,
                pages TEXT NOT NULL,
                download_url TEXT NOT NULL,
                description TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'published',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                date TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'unread',
                reply_note TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS bookmarks (
                id TEXT PRIMARY KEY,
                student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                UNIQUE(student_id, question_id)
            );

            CREATE TABLE IF NOT EXISTS practice_attempts (
                id TEXT PRIMARY KEY,
                student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                question_id TEXT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
                selected_answer INTEGER NOT NULL,
                is_correct INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS daily_challenges (
                id TEXT PRIMARY KEY,
                challenge_date TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL DEFAULT '1-Minute Rapid Sprint',
                question_ids TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS challenge_results (
                id TEXT PRIMARY KEY,
                student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                challenge_id TEXT NOT NULL REFERENCES daily_challenges(id) ON DELETE CASCADE,
                score INTEGER NOT NULL,
                total_questions INTEGER NOT NULL,
                time_taken INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                UNIQUE(student_id, challenge_id)
            );
            """
        )

        # Seed default Admin if none exists
        if conn.execute("SELECT COUNT(*) FROM users WHERE role IN ('admin','super_admin','editor')").fetchone()[0] == 0:
            conn.execute(
                "INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
                ("admin_usr_001", "admin@gktest.io", hash_password("admin123"), "Academy Administrator", "admin", now_iso()),
            )

        # Seed topics
        if conn.execute("SELECT COUNT(*) FROM topics").fetchone()[0] == 0:
            topics_seed = [
                ("top-1", "Indus Valley Civilization & Ancient Cities", "indus-valley-civilization", "Indian History", "Urban planning, Harappan seals, trade routes, Great Bath, and town planning architecture for UPSC & SSC.", 45, "published", "2026-01-12"),
                ("top-2", "Fundamental Rights & Constitutional Remedies (Art 12-35)", "fundamental-rights-remedies", "Indian Polity", "Six core freedoms, writ jurisdiction (Habeas Corpus, Mandamus, Quo-Warranto), and basic structure doctrine.", 62, "published", "2026-01-18"),
                ("top-3", "Indian River Systems & Himalayan Drainage", "indian-river-systems-himalayas", "Indian Geography", "Indus, Ganga, and Brahmaputra drainage networks, tributaries, river projects, and major dams.", 38, "published", "2026-01-25"),
                ("top-4", "Reserve Bank of India: Monetary Policy & Inflation Targets", "rbi-monetary-policy-inflation", "Indian Economy", "Repo rate, reverse repo, CRR, SLR, MPC framework, CPI/WPI metrics and economic indicators.", 29, "published", "2026-02-05"),
                ("top-5", "India Space Missions: Gaganyaan, Chandrayaan & Aditya-L1", "isro-space-missions-milestones", "General Science", "ISRO achievements, cryogenic engines, LVM3 launch vehicles, space probes, and future solar astronomy.", 34, "published", "2026-02-14"),
                ("top-6", "Modern Indian History: 1857 Revolt to Independence 1947", "modern-indian-freedom-struggle", "Indian History", "Chronology of freedom movements, Quit India, Non-Cooperation, Round Table Conferences, and Subhash Chandra Bose.", 54, "published", "2026-02-22"),
                ("top-7", "Biodiversity Hotspots & Biosphere Reserves of India", "biodiversity-hotspots-biospheres", "Environment & Ecology", "Western Ghats, Indo-Burma, Eastern Himalayas, endemic species, Wildlife Protection Act, and Ramsar sites.", 22, "draft", "2026-03-02"),
                ("top-8", "UNESCO World Heritage Sites & Classical Dances of India", "unesco-heritage-classical-dances", "Art & Culture", "8 Sangeet Natak Akademi classical dances, temple architecture (Nagara, Dravida, Vesara), and GI tags.", 18, "draft", "2026-03-10"),
            ]
            conn.executemany(
                "INSERT INTO topics (id, title, slug, subject, description, questions_count, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                topics_seed,
            )

        # Seed questions
        if conn.execute("SELECT COUNT(*) FROM questions").fetchone()[0] == 0:
            q_seed = [
                ("q-1", 'Which Article of the Indian Constitution is described by Dr. B.R. Ambedkar as the "Heart and Soul of the Constitution"?', "top-2", "Indian Polity", json.dumps(["Article 19", "Article 21", "Article 32", "Article 44"]), 2, "Article 32 guarantees the Right to Constitutional Remedies, empowering individuals to move the Supreme Court directly via writs.", "Easy", "MCQ", "UPSC / SSC", "published", "2026-01-15"),
                ("q-2", "Which of the following Indus Valley sites is famous for an ancient dockyard connected to the Sabarmati river basin?", "top-1", "Indian History", json.dumps(["Kalibangan", "Lothal", "Mohenjo-daro", "Banawali"]), 1, "Lothal in Gujarat was a prominent port city of the Harappan civilization with a massive tidal dockyard.", "Easy", "MCQ", "UPSC / SSC", "published", "2026-01-16"),
                ("q-3", "The Majuli Island, recognized as the world's largest river island, is located on which river?", "top-3", "Indian Geography", json.dumps(["Ganga", "Godavari", "Brahmaputra", "Narmada"]), 2, "Majuli is a river island situated on the Brahmaputra River in Assam.", "Medium", "MCQ", "RRB / SSC", "published", "2026-01-28"),
                ("q-4", "In India, the Monetary Policy Committee (MPC) consists of how many members, and who acts as its ex-officio Chairperson?", "top-4", "Indian Economy", json.dumps(["5 members, Union Finance Minister", "6 members, Governor of RBI", "7 members, Chief Economic Advisor", "6 members, Secretary of Economic Affairs"]), 1, "The MPC has 6 members and the Governor of RBI serves as its ex-officio Chairperson.", "Hard", "MCQ", "UPSC / Banking", "published", "2026-02-08"),
                ("q-5", "Which heavy-lift launch vehicle was configured by ISRO for launching the Gaganyaan crew module into low earth orbit?", "top-5", "General Science", json.dumps(["PSLV-C56", "GSLV Mk II", "LVM3 (GSLV Mk III)", "SSLV-D2"]), 2, "The Launch Vehicle Mark-3 (LVM3), human-rated as HLVM3, is selected for India's crewed Gaganyaan missions.", "Medium", "MCQ", "SSC / RRB", "published", "2026-02-18"),
                ("q-eng-1", 'Identify the figure of speech in the sentence: "The wind whispered secrets through the tall pines."', None, "English Language & Literature", json.dumps(["Simile", "Metaphor", "Personification", "Oxymoron"]), 2, "Personification attributes human qualities (whispering secrets) to non-human entities (the wind).", "Easy", "MCQ", "SSC / Teaching", "published", "2026-12-13"),
                ("q-hin-1", '"नीलकमल" शब्द में कौन-सा समास है?', None, "Hindi Language & Literature", json.dumps(["तत्पुरुष समास", "कर्मधारय समास", "द्वंद्व समास", "अव्ययीभाव समास"]), 1, "नीला है जो कमल — विशेषण-विशेष्य संबंध होने के कारण यहाँ कर्मधारय समास है।", "Easy", "MCQ", "State PSC / Teaching", "published", "2026-12-13"),
                ("q-odia-1", "ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ କିଏ ପରିଚିତ?", None, "Odia Language & Literature", json.dumps(["ଜଗନ୍ନାଥ ଦାସ", "ସାରଳା ଦାସ", "ବଳରାମ ଦାସ", "ଉପେନ୍ଦ୍ର ଭଞ୍ଜ"]), 1, "ମହାକବି ସାରଳା ଦାସ ଓଡ଼ିଆ ମହାଭାରତର ରଚୟିତା ତଥା ଓଡ଼ିଆ ସାହିତ୍ୟର ଆଦିକବି ଭାବରେ ପରିଚିତ।", "Easy", "MCQ", "OSSC / OPSC / OTET", "published", "2026-12-13"),
                ("q-math-1", "If the price of an article is increased by 25% and then decreased by 20%, what is the net percentage change?", None, "Mathematics & Quantitative Aptitude", json.dumps(["5% increase", "5% decrease", "No change (0%)", "2.5% increase"]), 2, "Net change = +25 - 20 + (25 * -20)/100 = 0%.", "Easy", "Previous Year Question", "SSC / RRB", "published", "2026-12-13"),
                ("q-pub-1", 'Who authored the seminal essay "The Study of Administration" (1887), widely regarded as the founding text of Public Administration?', None, "Public Administration", json.dumps(["Max Weber", "Woodrow Wilson", "Frederick Taylor", "Luther Gulick"]), 1, 'Woodrow Wilson published "The Study of Administration" in 1887.', "Medium", "Previous Year Question", "UPSC / State PSC", "published", "2026-12-13"),
                ("q-law-1", 'Which legal maxim means "no one can be a judge in his own cause"?', None, "Law & Legal Studies", json.dumps(["Audi alteram partem", "Nemo judex in causa sua", "Ignorantia juris non excusat", "Ubi jus ibi remedium"]), 1, "Nemo judex in causa sua is the rule against bias in Natural Justice.", "Medium", "MCQ", "CLAT / Judiciary", "published", "2026-12-13"),
            ]
            conn.executemany(
                "INSERT INTO questions (id, question, topic_id, subject, options, correct_index, explanation, difficulty, question_type, exam_tag, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                q_seed,
            )

        # Seed current_affairs
        if conn.execute("SELECT COUNT(*) FROM current_affairs").fetchone()[0] == 0:
            ca_seed = [
                ("ca-1", "India Inaugurates Strategic 2026 Deep-Sea Port Terminal on Western Coast", "Economy & Infrastructure", "2026-03-22", "State-of-the-art automated terminal commissioned to boost trade corridors.", "Forms a key node in the India-Middle East-Europe Economic Corridor (IMEC).", json.dumps(["Infrastructure", "Maritime", "IMEC"]), "published", "2026-03-22"),
                ("ca-2", "ISRO & NASA NISAR Satellite Mission Enters Final Orbital Operations Phase", "Science & Technology", "2026-03-18", "Joint synthetic aperture radar satellite tracks earth surface deformations.", "Dual-frequency L-band and S-band radar delivers global observations every 12 days.", json.dumps(["ISRO", "NASA", "NISAR"]), "published", "2026-03-18"),
            ]
            conn.executemany(
                "INSERT INTO current_affairs (id, title, category, date, summary, content, tags, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                ca_seed,
            )

        # Seed government_exams
        if conn.execute("SELECT COUNT(*) FROM government_exams").fetchone()[0] == 0:
            ex_seed = [
                ("ex-1", "UPSC Civil Services Examination (CSE) 2026", "UPSC", "UPSC", "Bachelor's Degree in any discipline. Age: 21-32 years.", "1,056+ Posts", "Prelims: May 24, 2026 | Mains: Sept 18-27, 2026", "Prelims -> Mains -> Interview", "Polity, History, Geography, Economy, Ecology, Ethics.", "https://upsc.gov.in", "published", "2026-01-10"),
                ("ex-2", "SSC Combined Graduate Level (CGL) Examination 2026", "Staff Selection Commission (SSC)", "SSC", "Bachelor's Degree. Age: 18-32 years.", "14,500+ Posts", "Tier-1: July 2026 | Tier-2: October 2026", "Tier-1 CBT -> Tier-2", "Reasoning, Quantitative Aptitude, General Awareness, English.", "https://ssc.gov.in", "published", "2026-01-20"),
            ]
            conn.executemany(
                "INSERT INTO government_exams (id, title, agency, category, eligibility, total_vacancies, exam_dates, stages, syllabus_summary, notification_url, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                ex_seed,
            )

        # Seed study_materials
        if conn.execute("SELECT COUNT(*) FROM study_materials").fetchone()[0] == 0:
            sm_seed = [
                ("sm-1", "Indian Polity 395 Articles & Constitutional Amendments Pocket Guide", "Indian Polity", "PDF Document", "4.8 MB", "64 Pages", "#", "Complete high-yield table of Fundamental Rights, DPSP, and Amendments.", "published", "2026-01-20"),
                ("sm-2", "Indian Rivers, Tributaries & Major Multipurpose Dams Map Chart", "Indian Geography", "Formula / Map Sheet", "6.2 MB", "18 Pages", "#", "Color-coded drainage basin charts and river origins.", "published", "2026-02-04"),
            ]
            conn.executemany(
                "INSERT INTO study_materials (id, title, subject, file_type, file_size, pages, download_url, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                sm_seed,
            )

        # Seed contact_messages
        if conn.execute("SELECT COUNT(*) FROM contact_messages").fetchone()[0] == 0:
            conn.execute(
                "INSERT INTO contact_messages (id, name, email, subject, message, date, status, reply_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                ("msg-1", "Saurabh Pandey", "saurabh.pandey98@gmail.com", "UPSC CSE Prelims 2026 Mock Test Schedule", "Dear GKTest Academy Team, will you be organizing a full-length Mock Test Series?", "2026-03-25T11:24:00Z", "unread", ""),
            )

        # Seed today's daily challenge
        today_str = date.today().isoformat()
        conn.execute(
            "INSERT OR IGNORE INTO daily_challenges (id, challenge_date, title, question_ids, created_at) VALUES (?, ?, ?, ?, ?)",
            ("dc-" + today_str, today_str, "Daily Speed Challenge — Mixed GS Sprint", json.dumps(["q-1", "q-2", "q-3", "q-4", "q-5"]), now_iso()),
        )
        conn.commit()


def user_payload(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "email": row["email"],
        "role": row["role"],
        "app_metadata": {"role": row["role"], "roles": [row["role"]]},
        "user_metadata": {"full_name": row["full_name"], "target_exam": row["target_exam"]},
        "full_name": row["full_name"],
        "target_exam": row["target_exam"],
        "created_at": row["created_at"],
    }


def create_session(conn: sqlite3.Connection, user_id: str, ttl_seconds: int = 86400 * 7) -> dict:
    token = secrets.token_urlsafe(32)
    expires_at = int(time.time()) + ttl_seconds
    conn.execute(
        "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (token, user_id, expires_at, now_iso()),
    )
    conn.commit()
    return {"access_token": token, "expires_at": expires_at}


def get_auth_user(handler: http.server.BaseHTTPRequestHandler) -> sqlite3.Row | None:
    auth = handler.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    token = auth[7:].strip()
    if not token:
        return None
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT u.* FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > ? AND u.is_active = 1
            """,
            (token, int(time.time())),
        ).fetchone()
    return row


class GKTestHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        return  # quiet clean console

    def send_json(self, code: int, data: dict | list) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/sqlite/health":
            self.send_json(200, {"ok": True, "engine": "sqlite", "db": "data/gktest.db"})
            return

        if path == "/admin/env.js":
            js = b"window.__ENV = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SQLITE_MODE: true };"
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(js)))
            self.end_headers()
            self.wfile.write(js)
            return

        if path == "/api/config":
            self.send_json(200, {"SUPABASE_URL": "", "SUPABASE_ANON_KEY": "", "SQLITE_MODE": True})
            return

        # Admin Session
        if path == "/api/admin/session":
            user = get_auth_user(self)
            if not user:
                self.send_json(200, {"session": None, "user": None, "isAdmin": False})
                return
            is_admin = user["role"] in ("admin", "super_admin", "editor")
            self.send_json(200, {"session": {"user": user_payload(user)}, "user": user_payload(user), "isAdmin": is_admin})
            return

        # Admin Data Sync
        if path == "/api/admin/sync":
            user = get_auth_user(self)
            if not user or user["role"] not in ("admin", "super_admin", "editor"):
                self.send_json(403, {"error": "Administrator privileges required"})
                return
            with get_db() as conn:
                def rows(sql):
                    return [dict(r) for r in conn.execute(sql).fetchall()]

                questions = rows("SELECT * FROM questions ORDER BY created_at DESC")
                for q in questions:
                    q["options"] = json.loads(q["options"]) if isinstance(q["options"], str) else q["options"]
                affairs = rows("SELECT * FROM current_affairs ORDER BY created_at DESC")
                for a in affairs:
                    a["tags"] = json.loads(a["tags"]) if isinstance(a["tags"], str) else a["tags"]

                self.send_json(200, {
                    "topics": rows("SELECT * FROM topics ORDER BY created_at DESC"),
                    "questions": questions,
                    "current_affairs": affairs,
                    "government_exams": rows("SELECT * FROM government_exams ORDER BY created_at DESC"),
                    "study_materials": rows("SELECT * FROM study_materials ORDER BY created_at DESC"),
                    "contact_messages": rows("SELECT * FROM contact_messages ORDER BY date DESC"),
                    "students": rows("SELECT id, full_name, email, target_exam, created_at FROM users WHERE role = 'student' ORDER BY created_at DESC"),
                    "attempts": rows("SELECT student_id, is_correct FROM practice_attempts"),
                    "challenge_results": rows("SELECT id FROM challenge_results"),
                    "daily_challenges": rows("SELECT * FROM daily_challenges ORDER BY challenge_date DESC"),
                })
            return

        # Student Session & Dashboard
        if path == "/api/student/dashboard":
            user = get_auth_user(self)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            today_str = date.today().isoformat()
            with get_db() as conn:
                topics = [dict(r) for r in conn.execute("SELECT * FROM topics WHERE status = 'published' ORDER BY title").fetchall()]
                questions = [dict(r) for r in conn.execute("SELECT * FROM questions WHERE status = 'published' ORDER BY created_at DESC").fetchall()]
                for q in questions:
                    q["options"] = json.loads(q["options"])
                bookmarks = [dict(r) for r in conn.execute("SELECT * FROM bookmarks WHERE student_id = ? ORDER BY created_at DESC", (user["id"],)).fetchall()]
                attempts = [dict(r) for r in conn.execute("SELECT * FROM practice_attempts WHERE student_id = ? ORDER BY created_at DESC", (user["id"],)).fetchall()]
                for a in attempts:
                    a["is_correct"] = bool(a["is_correct"])
                challenge = conn.execute("SELECT * FROM daily_challenges WHERE challenge_date = ?", (today_str,)).fetchone()
                ch_dict = dict(challenge) if challenge else None
                if ch_dict:
                    ch_dict["question_ids"] = json.loads(ch_dict["question_ids"])
                ch_hist = [dict(r) for r in conn.execute("SELECT * FROM challenge_results WHERE student_id = ? ORDER BY created_at DESC", (user["id"],)).fetchall()]

            self.send_json(200, {
                "user": user_payload(user),
                "topics": topics,
                "questions": questions,
                "bookmarks": bookmarks,
                "attempts": attempts,
                "challenge": ch_dict,
                "challengeHistory": ch_hist,
            })
            return

        # Public subject content
        if path.startswith("/api/public/subject"):
            qs = urllib.parse.parse_qs(parsed.query)
            subj = qs.get("name", [""])[0]
            with get_db() as conn:
                chapters = [dict(r) for r in conn.execute("SELECT * FROM chapters WHERE subject = ? AND status = 'published' ORDER BY chapter_number", (subj,)).fetchall()]
                topics = [dict(r) for r in conn.execute("SELECT * FROM topics WHERE subject = ? AND status = 'published' ORDER BY created_at DESC", (subj,)).fetchall()]
                questions = [dict(r) for r in conn.execute("SELECT * FROM questions WHERE subject = ? AND status = 'published' ORDER BY created_at DESC", (subj,)).fetchall()]
                for q in questions:
                    q["options"] = json.loads(q["options"])
                materials = [dict(r) for r in conn.execute("SELECT * FROM study_materials WHERE subject = ? AND status = 'published' ORDER BY created_at DESC", (subj,)).fetchall()]
            self.send_json(200, {"chapters": chapters, "topics": topics, "questions": questions, "study_materials": materials})
            return

        # Static files
        rel = urllib.parse.unquote(path.lstrip("/")) or "index.html"
        file_path = ROOT_DIR / rel
        if file_path.is_dir():
            file_path = file_path / "index.html"
        elif not file_path.exists() and (ROOT_DIR / f"{rel}.html").exists():
            file_path = ROOT_DIR / f"{rel}.html"
        elif not file_path.exists() and (rel.startswith("admin/") or rel == "admin") and "." not in Path(rel).name:
            file_path = ROOT_DIR / "admin" / "dashboard.html"
        elif not file_path.exists() and rel.startswith("government-exams/") and "." not in Path(rel).name:
            file_path = ROOT_DIR / "government-exams" / "detail.html"
        elif not file_path.exists() and (rel.startswith("mcqs/") or rel == "mcqs") and "." not in Path(rel).name:
            file_path = ROOT_DIR / "mcqs" / "index.html"

        if file_path.is_file():
            raw = file_path.read_bytes()
            ctype, _ = mimetypes.guess_type(str(file_path))
            if file_path.suffix == ".svg":
                ctype = "image/svg+xml"
            self.send_response(200)
            self.send_header("Content-Type", ctype or "application/octet-stream")
            self.send_header("Content-Length", str(len(raw)))
            if rel.startswith("admin"):
                self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            self.end_headers()
            self.wfile.write(raw)
        else:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b"404 Not Found")

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        body = self.read_json()

        # Admin Login
        if path == "/api/admin/login":
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            with get_db() as conn:
                user = conn.execute("SELECT * FROM users WHERE lower(email) = ? AND is_active = 1", (email,)).fetchone()
                if not user or not verify_password(password, user["password_hash"]):
                    self.send_json(401, {"success": False, "message": "Invalid email or password."})
                    return
                if user["role"] not in ("admin", "super_admin", "editor"):
                    self.send_json(403, {"success": False, "message": "Access denied. You do not have administrator privileges."})
                    return
                sess = create_session(conn, user["id"])
                sess["user"] = user_payload(user)
            self.send_json(200, {"success": True, "user": sess["user"], "session": sess})
            return

        # Logout (admin or student)
        if path in ("/api/admin/logout", "/api/student/logout"):
            auth = self.headers.get("Authorization", "")
            if auth.startswith("Bearer "):
                token = auth[7:].strip()
                with get_db() as conn:
                    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
                    conn.commit()
            self.send_json(200, {"success": True})
            return

        # Student Register
        if path == "/api/student/register":
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            full_name = (body.get("full_name") or "").strip()
            target_exam = (body.get("target_exam") or "UPSC Civil Services Examination").strip()
            if len(full_name) < 2 or not email or len(password) < 6:
                self.send_json(400, {"error": "Valid name, email, and password (6+ chars) are required."})
                return
            with get_db() as conn:
                if conn.execute("SELECT 1 FROM users WHERE lower(email) = ?", (email,)).fetchone():
                    self.send_json(409, {"error": "An account with this email already exists. Please sign in instead."})
                    return
                uid = "stu_" + secrets.token_hex(8)
                conn.execute(
                    "INSERT INTO users (id, email, password_hash, full_name, role, target_exam, is_active, created_at) VALUES (?, ?, ?, ?, 'student', ?, 1, ?)",
                    (uid, email, hash_password(password), full_name, target_exam, now_iso()),
                )
                user = conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
                sess = create_session(conn, uid)
                sess["user"] = user_payload(user)
            self.send_json(200, {"user": sess["user"], "session": sess})
            return

        # Student Login
        if path == "/api/student/login":
            email = (body.get("email") or "").strip().lower()
            password = body.get("password") or ""
            with get_db() as conn:
                user = conn.execute("SELECT * FROM users WHERE lower(email) = ? AND is_active = 1", (email,)).fetchone()
                if not user or not verify_password(password, user["password_hash"]):
                    self.send_json(401, {"error": "Invalid email or password."})
                    return
                sess = create_session(conn, user["id"])
                sess["user"] = user_payload(user)
            self.send_json(200, {"user": sess["user"], "session": sess})
            return

        # Student Target Exam Update
        if path == "/api/student/profile":
            user = get_auth_user(self)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            target_exam = (body.get("target_exam") or "").strip()
            if target_exam:
                with get_db() as conn:
                    conn.execute("UPDATE users SET target_exam = ? WHERE id = ?", (target_exam, user["id"]))
                    conn.commit()
            self.send_json(200, {"success": True, "target_exam": target_exam})
            return

        # Student Bookmarks Toggle
        if path == "/api/student/bookmarks/toggle":
            user = get_auth_user(self)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            qid = body.get("question_id")
            with get_db() as conn:
                existing = conn.execute("SELECT id FROM bookmarks WHERE student_id = ? AND question_id = ?", (user["id"], qid)).fetchone()
                if existing:
                    conn.execute("DELETE FROM bookmarks WHERE id = ?", (existing["id"],))
                    conn.commit()
                    self.send_json(200, {"saved": False, "id": existing["id"]})
                else:
                    bid = "bm_" + secrets.token_hex(8)
                    ts = now_iso()
                    conn.execute("INSERT INTO bookmarks (id, student_id, question_id, created_at) VALUES (?, ?, ?, ?)", (bid, user["id"], qid, ts))
                    conn.commit()
                    self.send_json(200, {"saved": True, "bookmark": {"id": bid, "student_id": user["id"], "question_id": qid, "created_at": ts}})
            return

        # Student Practice Attempt
        if path == "/api/student/attempts":
            user = get_auth_user(self)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            qid = body.get("question_id")
            selected = int(body.get("selected_answer", -1))
            with get_db() as conn:
                q = conn.execute("SELECT * FROM questions WHERE id = ? AND status = 'published'", (qid,)).fetchone()
                if not q:
                    self.send_json(404, {"error": "Question not found"})
                    return
                is_correct = 1 if selected == int(q["correct_index"]) else 0
                aid = "att_" + secrets.token_hex(8)
                conn.execute(
                    "INSERT INTO practice_attempts (id, student_id, question_id, selected_answer, is_correct, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                    (aid, user["id"], qid, selected, is_correct, now_iso()),
                )
                conn.commit()
            self.send_json(200, {"is_correct": bool(is_correct), "correct_index": int(q["correct_index"]), "explanation": q["explanation"]})
            return

        # Student Daily Challenge Submit
        if path == "/api/student/challenge/submit":
            user = get_auth_user(self)
            if not user:
                self.send_json(401, {"error": "Authentication required"})
                return
            cid = body.get("challenge_id")
            score = int(body.get("score", 0))
            total = int(body.get("total_questions", 1))
            time_taken = int(body.get("time_taken", 0))
            answers = body.get("answers") or []
            with get_db() as conn:
                if conn.execute("SELECT 1 FROM challenge_results WHERE student_id = ? AND challenge_id = ?", (user["id"], cid)).fetchone():
                    self.send_json(409, {"error": "Challenge already submitted"})
                    return
                rid = "cr_" + secrets.token_hex(8)
                ts = now_iso()
                conn.execute(
                    "INSERT INTO challenge_results (id, student_id, challenge_id, score, total_questions, time_taken, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (rid, user["id"], cid, score, total, time_taken, ts),
                )
                for a in answers:
                    conn.execute(
                        "INSERT INTO practice_attempts (id, student_id, question_id, selected_answer, is_correct, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                        ("att_" + secrets.token_hex(8), user["id"], a["question_id"], int(a["selected_answer"]), 1 if a["is_correct"] else 0, ts),
                    )
                conn.commit()
            self.send_json(200, {"result": {"id": rid, "student_id": user["id"], "challenge_id": cid, "score": score, "total_questions": total, "time_taken": time_taken, "created_at": ts}})
            return

        # Admin CMS Mutations (topics, questions, current_affairs, government_exams, study_materials, contact_messages, daily_challenges)
        if path == "/api/admin/mutate":
            user = get_auth_user(self)
            if not user or user["role"] not in ("admin", "super_admin", "editor"):
                self.send_json(403, {"error": "Administrator privileges required"})
                return
            action = body.get("action")
            table = body.get("table")
            row = body.get("row") or {}
            row_id = body.get("id") or row.get("id")
            allowed_tables = {"topics", "questions", "current_affairs", "government_exams", "study_materials", "contact_messages", "daily_challenges"}
            if table not in allowed_tables:
                self.send_json(400, {"error": "Invalid table"})
                return
            with get_db() as conn:
                if action == "delete":
                    conn.execute(f"DELETE FROM {table} WHERE id = ?", (row_id,))
                    conn.commit()
                    self.send_json(200, {"success": True})
                    return
                if action in ("insert", "update", "upsert"):
                    clean = dict(row)
                    for json_col in ("options", "tags", "question_ids"):
                        if json_col in clean and not isinstance(clean[json_col], str):
                            clean[json_col] = json.dumps(clean[json_col], ensure_ascii=False)
                    if "created_at" not in clean and table != "contact_messages":
                        clean["created_at"] = now_iso()
                    cols = list(clean.keys())
                    placeholders = ", ".join(["?"] * len(cols))
                    col_list = ", ".join(cols)
                    updates = ", ".join([f"{c} = excluded.{c}" for c in cols if c != "id"])
                    conn.execute(
                        f"INSERT INTO {table} ({col_list}) VALUES ({placeholders}) ON CONFLICT(id) DO UPDATE SET {updates}",
                        [clean[c] for c in cols],
                    )
                    conn.commit()
                    self.send_json(200, {"success": True})
                    return
            self.send_json(400, {"error": "Unsupported action"})
            return

        self.send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    init_db()
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), GKTestHandler)
    print(f"SERVER_STARTED: http://localhost:{PORT}/ (SQLite: {DB_PATH})", flush=True)
    server.serve_forever()
