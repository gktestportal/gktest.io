function detectDeviceFromUA(ua = '') {
  const s = ua.toLowerCase();
  if (/(ipad|tablet|playbook|silk)|(android(?!.*mobile))/.test(s)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(s)) return 'Mobile';
  return 'Desktop';
}

function classifySource(referrer = '') {
  const r = String(referrer || '').toLowerCase();
  if (!r) return 'Direct';
  if (r.includes('google.') || r.includes('bing.') || r.includes('duckduckgo.') || r.includes('yahoo.')) {
    return 'Google';
  }
  if (
    r.includes('youtube.com') ||
    r.includes('facebook.com') ||
    r.includes('instagram.com') ||
    r.includes('t.me') ||
    r.includes('twitter.com') ||
    r.includes('x.com') ||
    r.includes('linkedin.com') ||
    r.includes('whatsapp.com')
  ) {
    return 'Social Media';
  }
  return 'Referral';
}

async function ensureD1Tables(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dedupe_key TEXT UNIQUE NOT NULL,
      event_type TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      student_ref TEXT,
      student_label TEXT,
      path TEXT,
      page_title TEXT,
      source TEXT DEFAULT 'Direct',
      country TEXT DEFAULT 'Unknown',
      device TEXT DEFAULT 'Desktop',
      subject TEXT,
      main_category TEXT,
      difficulty TEXT,
      question_id TEXT,
      is_correct INTEGER,
      score_delta INTEGER DEFAULT 0,
      answered_count INTEGER DEFAULT 0,
      total_questions INTEGER DEFAULT 0,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS student_registry (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_ref TEXT UNIQUE NOT NULL,
      display_name TEXT NOT NULL,
      target_exam TEXT,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS questions (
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
      approval_status TEXT DEFAULT 'approved',
      state_tag TEXT DEFAULT '',
      batch_id TEXT DEFAULT '',
      entry_method TEXT DEFAULT 'single',
      topics_json TEXT DEFAULT '[]'
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS hidden_questions (
      id TEXT PRIMARY KEY,
      hidden_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS portal_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS student_accounts (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      target_exam TEXT DEFAULT 'UPSC / State PSC',
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'student',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      billing_cycle TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      price_inr INTEGER NOT NULL,
      features_json TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS student_subscriptions (
      id TEXT PRIMARY KEY,
      student_email TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL DEFAULT 'free',
      plan_id TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      starts_at TEXT,
      expires_at TEXT,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS payment_transactions (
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
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS study_materials (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      topic TEXT,
      access_tier TEXT DEFAULT 'free',
      material_type TEXT DEFAULT 'notes',
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS mock_tests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      access_tier TEXT DEFAULT 'free',
      duration_minutes INTEGER DEFAULT 30,
      question_ids_json TEXT NOT NULL,
      is_pyq INTEGER DEFAULT 0,
      year_label TEXT,
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS free_daily_usage (
      usage_key TEXT PRIMARY KEY,
      student_ref TEXT NOT NULL,
      usage_date TEXT NOT NULL,
      count INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS portal_subjects (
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
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS import_batches (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category_mode TEXT NOT NULL DEFAULT 'subject',
      selected_categories_json TEXT NOT NULL DEFAULT '{}',
      total_questions INTEGER DEFAULT 0,
      published_count INTEGER DEFAULT 0,
      draft_count INTEGER DEFAULT 0,
      failed_count INTEGER DEFAULT 0,
      needs_review_count INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'completed',
      failed_items_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
  ]);

  // Safe additive column migration & subject rename preservation
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN access_tier TEXT DEFAULT 'free'`).run();
  } catch (_) {}
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN approval_status TEXT DEFAULT 'approved'`).run();
  } catch (_) {}
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN state_tag TEXT DEFAULT ''`).run();
  } catch (_) {}
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN batch_id TEXT DEFAULT ''`).run();
  } catch (_) {}
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN entry_method TEXT DEFAULT 'single'`).run();
  } catch (_) {}
  try {
    await db.prepare(`ALTER TABLE questions ADD COLUMN topics_json TEXT DEFAULT '[]'`).run();
  } catch (_) {}
  try {
    await db.prepare(`UPDATE questions SET main_category = 'State Special GK' WHERE main_category = 'Odisha Special GK'`).run();
    await db.prepare(`UPDATE study_materials SET subject = 'State Special GK' WHERE subject = 'Odisha Special GK'`).run();
    await db.prepare(`UPDATE portal_subjects SET name = 'State Special GK' WHERE name = 'Odisha Special GK'`).run();
  } catch (_) {}

  await seedDefaultPortalData(db);
}

const DEFAULT_PLANS = [
  {
    id: 'plan_monthly',
    name: 'Monthly Aspirant Pro',
    billingCycle: 'monthly',
    durationDays: 30,
    priceInr: 199,
    features: ['All 7 Premium Subjects', 'Unlimited AI MCQ Studio', 'Full-Length Timed Mock Exams', 'PYQ Bank & Time Analytics'],
    isActive: true,
  },
  {
    id: 'plan_quarterly',
    name: 'Quarterly Exam Sprint',
    billingCycle: 'quarterly',
    durationDays: 90,
    priceInr: 499,
    features: ['Everything in Monthly', 'State Special GK & UPSC GS', 'Sectional Speed Tests', 'Save 17% vs Monthly'],
    isActive: true,
  },
  {
    id: 'plan_half_yearly',
    name: 'Half-Yearly Selection Pack',
    billingCycle: 'half-yearly',
    durationDays: 180,
    priceInr: 899,
    features: ['6 Months Full Access', 'Exclusive PDF Study Notes', 'Interview & Personality Module', 'Priority Doubt Support'],
    isActive: true,
  },
  {
    id: 'plan_annual',
    name: 'Annual Ranker Pass',
    billingCycle: 'annual',
    durationDays: 365,
    priceInr: 1499,
    features: ['365 Days Unlimited Access', 'All Future Mock Series', 'Full Analytics & Accuracy Reports', 'Best Value (Save 37%)'],
    isActive: true,
  },
];

const DEFAULT_PORTAL_SETTINGS = {
  freeDailyLimit: 15,
  freeMockTestsEnabled: true,
  premiumFeaturesEnabled: true,
  aiGenerationEnabled: true,
};

async function seedDefaultPortalData(db) {
  const now = new Date().toISOString();
  await db
    .prepare(`INSERT OR IGNORE INTO portal_settings (key, value_json, updated_at) VALUES (?, ?, ?)`)
    .bind('portal_config', JSON.stringify(DEFAULT_PORTAL_SETTINGS), now)
    .run();

  for (const plan of DEFAULT_PLANS) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO subscription_plans
         (id, name, billing_cycle, duration_days, price_inr, features_json, is_active, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(plan.id, plan.name, plan.billingCycle, plan.durationDays, plan.priceInr, JSON.stringify(plan.features), 1, now)
      .run();
  }
}

function getSigningSecret(env) {
  return env.PORTAL_SIGNING_SECRET || env.ADMIN_ANALYTICS_TOKEN || 'gktest-portal-hmac-secret-2026';
}

function toBase64Url(bytes) {
  let str = '';
  for (let i = 0; i < bytes.length; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function signPayload(payload, secret) {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return `${body}.${toBase64Url(new Uint8Array(sigBuf))}`;
}

async function verifySignedToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const ok = await crypto.subtle.verify('HMAC', key, fromBase64Url(sig), new TextEncoder().encode(body));
    if (!ok) return null;
    const jsonStr = new TextDecoder().decode(fromBase64Url(body));
    return JSON.parse(jsonStr);
  } catch (_) {
    return null;
  }
}

async function hashPassword(password, salt) {
  return sha256Hex(`${salt}:${password}`);
}

function isAdminAuthorized(request, env) {
  const token = request.headers.get('X-Admin-Auth') || '';
  const expected = env.ADMIN_ANALYTICS_TOKEN || 'gktest-admin-urmilasamal100@gmail.com';
  return token === expected;
}

async function resolveAccessContext(request, env) {
  if (isAdminAuthorized(request, env)) {
    return {
      isAuthenticated: true,
      isAdmin: true,
      isPremium: true,
      tier: 'admin',
      email: 'urmilasamal100@gmail.com',
      name: 'GKTest Admin',
      subscription: { tier: 'premium', status: 'active', expiresAt: null, planId: 'admin_override' },
    };
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const studentToken = request.headers.get('X-Student-Token') || bearer || '';
  const payload = await verifySignedToken(studentToken, getSigningSecret(env));

  if (!payload || !payload.email) {
    return {
      isAuthenticated: false,
      isAdmin: false,
      isPremium: false,
      tier: 'free',
      email: null,
      name: null,
      subscription: { tier: 'free', status: 'free', expiresAt: null, planId: null },
    };
  }

  const nowIso = new Date().toISOString();
  let sub = { tier: 'free', status: 'free', expiresAt: null, startsAt: null, planId: null };

  if (env.DB) {
    await ensureD1Tables(env.DB);
    const row = await env.DB.prepare(`SELECT * FROM student_subscriptions WHERE student_email = ?`)
      .bind(payload.email.toLowerCase())
      .first();
    if (row) {
      const expired = row.expires_at && row.expires_at <= nowIso;
      if (expired && row.status === 'active') {
        await env.DB.prepare(
          `UPDATE student_subscriptions SET tier = 'free', status = 'expired', updated_at = ? WHERE student_email = ?`
        )
          .bind(nowIso, payload.email.toLowerCase())
          .run();
        sub = { tier: 'free', status: 'expired', expiresAt: row.expires_at, startsAt: row.starts_at, planId: row.plan_id };
      } else {
        sub = {
          tier: row.tier === 'premium' && row.status === 'active' && !expired ? 'premium' : 'free',
          status: expired ? 'expired' : row.status,
          expiresAt: row.expires_at,
          startsAt: row.starts_at,
          planId: row.plan_id,
        };
      }
    }
  } else if (payload.subTier === 'premium' && payload.subExpiresAt && payload.subExpiresAt > nowIso) {
    sub = {
      tier: 'premium',
      status: 'active',
      expiresAt: payload.subExpiresAt,
      startsAt: payload.subStartsAt || null,
      planId: payload.planId || null,
    };
  }

  return {
    isAuthenticated: true,
    isAdmin: false,
    isPremium: sub.tier === 'premium' && sub.status === 'active',
    tier: sub.tier,
    email: payload.email.toLowerCase(),
    name: payload.name || 'Aspirant',
    targetExam: payload.targetExam || 'Competitive Exams',
    subscription: sub,
  };
}

async function getSubjectAccessRules(db) {
  const premiumSubjects = new Set();
  const premiumTopicKeys = new Set();
  const draftSubjects = new Set();
  const rows = await db.prepare(`SELECT name, access_level, status, topics_json FROM portal_subjects`).all();
  for (const r of rows.results || []) {
    const subjName = r.name === 'Odisha Special GK' ? 'State Special GK' : r.name;
    if (r.status === 'draft') draftSubjects.add(subjName);
    if (r.access_level === 'premium') premiumSubjects.add(subjName);
    try {
      const topics = JSON.parse(r.topics_json || '[]');
      for (const t of topics) {
        if (t && t.name && t.accessLevel === 'premium') {
          premiumTopicKeys.add(`${subjName}::${t.name}`);
        }
      }
    } catch (_) {}
  }
  return { premiumSubjects, premiumTopicKeys, draftSubjects };
}

function jsonRes(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Lightweight Cloudflare edge metadata (country & device without storing PII)
    if (url.pathname === '/api/analytics/meta' && request.method === 'GET') {
      const country = request.cf?.country || 'Unknown';
      const device = detectDeviceFromUA(request.headers.get('User-Agent') || '');
      return new Response(
        JSON.stringify({ country, device, d1Connected: Boolean(env.DB) }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Record analytics events to Cloudflare D1 (if bound)
    if (url.pathname === '/api/analytics/event' && request.method === 'POST') {
      try {
        const body = await request.json();
        const country = body.country || request.cf?.country || 'Unknown';
        const device = body.device || detectDeviceFromUA(request.headers.get('User-Agent') || '');
        const source = body.source || classifySource(body.referrer || '');
        const createdAt = body.createdAt || new Date().toISOString();

        if (!env.DB) {
          return new Response(
            JSON.stringify({ ok: true, storedIn: 'client-only', country, device, source }),
            { headers: { 'Content-Type': 'application/json' } }
          );
        }

        await ensureD1Tables(env.DB);
        await env.DB.prepare(
          `INSERT OR IGNORE INTO analytics_events (
            dedupe_key, event_type, visitor_id, student_ref, student_label,
            path, page_title, source, country, device,
            subject, main_category, difficulty, question_id,
            is_correct, score_delta, answered_count, total_questions, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            String(body.dedupeKey || `${body.eventType}-${Date.now()}`),
            String(body.eventType || 'page_view'),
            String(body.visitorId || 'anon'),
            body.studentRef ? String(body.studentRef) : null,
            body.studentLabel ? String(body.studentLabel).slice(0, 40) : null,
            body.path ? String(body.path).slice(0, 180) : '/',
            body.pageTitle ? String(body.pageTitle).slice(0, 120) : '',
            source,
            country,
            device,
            body.subject || null,
            body.mainCategory || null,
            body.difficulty || null,
            body.questionId || null,
            body.isCorrect === undefined || body.isCorrect === null ? null : (body.isCorrect ? 1 : 0),
            Number(body.scoreDelta || 0),
            Number(body.answeredCount || 0),
            Number(body.totalQuestions || 0),
            createdAt
          )
          .run();

        if (body.eventType === 'student_register' && body.studentRef) {
          await env.DB.prepare(
            `INSERT OR IGNORE INTO student_registry (student_ref, display_name, target_exam, created_at)
             VALUES (?, ?, ?, ?)`
          )
            .bind(
              String(body.studentRef),
              String(body.studentLabel || 'Aspirant').slice(0, 40),
              String(body.targetExam || 'General GK').slice(0, 60),
              createdAt
            )
            .run();
        }

        return new Response(
          JSON.stringify({ ok: true, storedIn: 'd1', country, device, source }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || 'Failed to track event' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 3. Admin-only D1 raw events query within selected date range (no private emails returned)
    if (url.pathname === '/api/analytics/events' && request.method === 'GET') {
      if (!isAdminAuthorized(request, env)) {
        return new Response(JSON.stringify({ error: 'Unauthorized: Administrator access required.' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (!env.DB) {
        return new Response(
          JSON.stringify({ d1Connected: false, events: [], totalStudentsAllTime: 0 }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      }

      try {
        await ensureD1Tables(env.DB);
        const fromIso = url.searchParams.get('from') || '1970-01-01T00:00:00.000Z';
        const toIso = url.searchParams.get('to') || '2999-12-31T23:59:59.999Z';

        const rows = await env.DB.prepare(
          `SELECT dedupe_key AS dedupeKey, event_type AS eventType, visitor_id AS visitorId,
                  student_ref AS studentRef, student_label AS studentLabel, path, page_title AS pageTitle,
                  source, country, device, subject, main_category AS mainCategory, difficulty,
                  question_id AS questionId, is_correct AS isCorrect, score_delta AS scoreDelta,
                  answered_count AS answeredCount, total_questions AS totalQuestions, created_at AS createdAt
           FROM analytics_events
           WHERE created_at >= ? AND created_at <= ?
           ORDER BY created_at DESC
           LIMIT 10000`
        )
          .bind(fromIso, toIso)
          .all();

        const studentCountRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM student_registry`).first();

        return new Response(
          JSON.stringify({
            d1Connected: true,
            events: rows.results || [],
            totalStudentsAllTime: Number(studentCountRow?.cnt || 0),
          }),
          { headers: { 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || 'Database query error' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 3b. Admin-only analytics path cleanup
    if (url.pathname === '/api/analytics/events' && request.method === 'DELETE') {
      if (!isAdminAuthorized(request, env)) {
        return new Response(JSON.stringify({ error: 'Unauthorized: Administrator access required.' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (!env.DB) {
        return new Response(JSON.stringify({ d1Connected: false, deleted: true }), {
          headers: { 'Content-Type': 'application/json' },
        });
      }
      try {
        await ensureD1Tables(env.DB);
        const targetPath = url.searchParams.get('path');
        const queryOnly = url.searchParams.get('queryOnly') === '1';
        const mode = url.searchParams.get('mode') || '';
        if (mode === 'reset_pages') {
          await env.DB.prepare(`DELETE FROM analytics_events WHERE event_type = 'page_view'`).run();
        } else if (mode === 'recreate_pages') {
          await env.DB.prepare(
            `DELETE FROM analytics_events WHERE event_type = 'page_view' AND (path LIKE '%?%' OR path LIKE '/admin%' OR path IS NULL OR path = '')`
          ).run();
        } else if (queryOnly) {
          await env.DB.prepare(`DELETE FROM analytics_events WHERE path LIKE '%?%'`).run();
        } else if (targetPath) {
          await env.DB.prepare(`DELETE FROM analytics_events WHERE path = ?`).bind(targetPath).run();
        }
        return new Response(JSON.stringify({ d1Connected: true, deleted: true, mode: mode || 'path' }), {
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message || 'Delete failed' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    // 4. Questions Database API (tier & approval gated on GET, admin-protected POST/PUT/DELETE)
    if (url.pathname === '/api/questions') {
      if (request.method === 'GET') {
        const ctx = await resolveAccessContext(request, env);
        const scope = url.searchParams.get('scope') || 'all';
        const includePending = url.searchParams.get('includePending') === '1';

        if (scope === 'pending' && !ctx.isAdmin) {
          return jsonRes(
            { error: 'Forbidden: Admin authorization required.' },
            403
          );
        }
        if (includePending && !ctx.isAdmin) {
          return jsonRes({ error: 'Forbidden: Admin authorization required to inspect unapproved drafts.' }, 403);
        }

        if (!env.DB) {
          return jsonRes({ d1Connected: false, questions: [], hiddenIds: [], accessTier: 'open' });
        }
        try {
          await ensureD1Tables(env.DB);
          let sql = `SELECT * FROM questions`;
          const conditions = [];
          if (!ctx.isAdmin) {
            conditions.push(`(approval_status IS NULL OR approval_status = 'approved')`);
          }
          if (scope === 'pending' && ctx.isAdmin) {
            conditions.push(`approval_status = 'pending'`);
          }
          if (conditions.length > 0) {
            sql += ` WHERE ` + conditions.join(' AND ');
          }
          sql += ` ORDER BY created_at DESC LIMIT 2000`;

          const qRows = await env.DB.prepare(sql).all();
          const hRows = await env.DB.prepare(`SELECT id FROM hidden_questions`).all();
          const rules = await getSubjectAccessRules(env.DB);
          const questions = (qRows.results || [])
            .map((r) => {
              const normMain = r.main_category === 'Odisha Special GK' ? 'State Special GK' : r.main_category;
              const isSubjectLocked = rules.premiumSubjects.has(normMain) || rules.premiumTopicKeys.has(`${normMain}::${r.sub_category}`);
              const effectiveTier =
                r.access_tier === 'both'
                  ? 'both'
                  : r.access_tier === 'premium' || isSubjectLocked
                  ? 'premium'
                  : 'free';
              return {
                id: r.id,
                mainCategory: normMain,
                subCategory: r.sub_category,
                subject: r.subject === 'Odisha Special GK' ? 'State Special GK' : r.subject,
                difficulty: r.difficulty,
                ageGroup: r.age_group,
                educationLevel: r.education_level,
                exam: r.exam,
                question: r.question,
                options: JSON.parse(r.options_json || '[]'),
                correctIndex: Number(r.correct_index || 0),
                explanation: r.explanation || '',
                source: r.source || 'admin',
                generatedBy: r.generated_by || undefined,
                accessTier: effectiveTier,
                approvalStatus: r.approval_status || 'approved',
                stateTag: r.state_tag || '',
                batchId: r.batch_id || '',
                entryMethod: r.entry_method || (r.source === 'bulk' ? 'bulk' : r.source === 'ai' ? 'ai' : 'single'),
                topics: (() => {
                  try {
                    const parsed = JSON.parse(r.topics_json || '[]');
                    return Array.isArray(parsed) ? parsed : [];
                  } catch (_) {
                    return [];
                  }
                })(),
                createdAt: r.created_at,
                _inDraftSubject: rules.draftSubjects.has(normMain),
              };
            })
            .filter((q) => {
              if (!ctx.isAdmin && q._inDraftSubject) return false;
              delete q._inDraftSubject;
              return true;
            });
          return jsonRes({
            d1Connected: true,
            accessTier: ctx.tier,
            questions,
            hiddenIds: (hRows.results || []).map((h) => h.id),
          });
        } catch (err) {
          return jsonRes({ error: err.message }, 500);
        }
      }

      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Admin privileges required.' }, 401);
      }

      if (!env.DB) {
        return jsonRes({ ok: true, storedIn: 'client-only' });
      }

      try {
        await ensureD1Tables(env.DB);
        if (request.method === 'POST' || request.method === 'PUT') {
          const clean = (v) => String(v || '').replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').trim();
          const body = await request.json();
          const items = Array.isArray(body.questions) ? body.questions : [body];
          const now = new Date().toISOString();
          const savedIds = [];
          const failedItems = [];
          for (const q of items) {
            try {
              const qText = clean(q?.question);
              const qId = String(q?.id || '').trim();
              if (!qId || !qText) {
                failedItems.push({ id: qId || 'unknown', reason: 'Missing question ID or text' });
                continue;
              }
              const opts = Array.isArray(q.options) ? q.options.map((o) => clean(o)) : [];
              const targetStatus = q.approvalStatus === 'draft' ? 'draft' : q.approvalStatus === 'pending' ? 'pending' : 'approved';
              const cIdx = Number(q.correctIndex);
              if (targetStatus === 'approved' && (opts.length !== 4 || opts.some((o) => !o) || !Number.isInteger(cIdx) || cIdx < 0 || cIdx > 3)) {
                failedItems.push({ id: qId, question: qText, reason: 'Published MCQ must have 4 valid options and a valid answer (A-D)' });
                continue;
              }
              const safeOpts = [0, 1, 2, 3].map((idx) => opts[idx] || '');
              const safeCorrect = Number.isInteger(cIdx) && cIdx >= 0 && cIdx <= 3 ? cIdx : 0;
              const topicsList = Array.isArray(q.topics) ? q.topics.map((t) => clean(t)).filter(Boolean) : [];
              const entryMethod = q.entryMethod || (q.source === 'bulk' ? 'bulk' : q.source === 'ai' ? 'ai' : 'single');

              await env.DB.prepare(
                `INSERT OR REPLACE INTO questions (
                  id, main_category, sub_category, subject, difficulty, age_group,
                  education_level, exam, question, options_json, correct_index,
                  explanation, source, generated_by, created_at, updated_at, access_tier, approval_status, state_tag,
                  batch_id, entry_method, topics_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
                .bind(
                  qId,
                  clean(q.mainCategory || 'General Knowledge') || 'General Knowledge',
                  clean(q.subCategory || q.subject || 'Static GK') || 'Static GK',
                  clean(q.subject || q.subCategory || 'Static GK') || 'Static GK',
                  clean(q.difficulty || 'Medium') || 'Medium',
                  clean(q.ageGroup || 'All Ages') || 'All Ages',
                  clean(q.educationLevel || 'Competitive Exams') || 'Competitive Exams',
                  clean(q.exam || 'All Exams') || 'All Exams',
                  qText,
                  JSON.stringify(safeOpts),
                  safeCorrect,
                  clean(q.explanation || ''),
                  clean(q.source || 'admin') || 'admin',
                  q.generatedBy ? clean(q.generatedBy) : null,
                  String(q.createdAt || now),
                  now,
                  q.accessTier === 'both' ? 'both' : q.accessTier === 'premium' ? 'premium' : 'free',
                  targetStatus,
                  q.stateTag ? clean(q.stateTag) : '',
                  q.batchId ? clean(q.batchId) : '',
                  entryMethod,
                  JSON.stringify(topicsList)
                )
                .run();
              if (q.hideOriginalId) {
                await env.DB.prepare(`INSERT OR IGNORE INTO hidden_questions (id, hidden_at) VALUES (?, ?)`)
                  .bind(String(q.hideOriginalId), now)
                  .run();
              }
              savedIds.push(qId);
            } catch (itemErr) {
              failedItems.push({ id: q?.id || 'unknown', question: q?.question || '', reason: itemErr.message || 'Insert failed' });
            }
          }
          return jsonRes({ ok: failedItems.length === 0, storedIn: 'd1', savedIds, failedItems });
        }

        if (request.method === 'DELETE') {
          const id = url.searchParams.get('id');
          const batchId = url.searchParams.get('batchId');
          let bodyIds = [];
          try {
            const rawBody = await request.text();
            if (rawBody) {
              const parsed = JSON.parse(rawBody);
              if (Array.isArray(parsed?.ids)) bodyIds = parsed.ids.map((x) => String(x || '').trim()).filter(Boolean);
            }
          } catch (_) {}

          const now = new Date().toISOString();
          if (batchId) {
            await env.DB.prepare(`DELETE FROM questions WHERE batch_id = ?`).bind(batchId).run();
            await env.DB.prepare(`DELETE FROM import_batches WHERE id = ?`).bind(batchId).run();
            return jsonRes({ ok: true, storedIn: 'd1', deletedBatchId: batchId });
          }

          if (bodyIds.length > 0) {
            for (const delId of bodyIds) {
              await env.DB.prepare(`DELETE FROM questions WHERE id = ?`).bind(delId).run();
              await env.DB.prepare(`INSERT OR IGNORE INTO hidden_questions (id, hidden_at) VALUES (?, ?)`)
                .bind(delId, now)
                .run();
            }
            return jsonRes({ ok: true, storedIn: 'd1', deletedCount: bodyIds.length });
          }

          if (id) {
            await env.DB.prepare(`DELETE FROM questions WHERE id = ?`).bind(id).run();
            await env.DB.prepare(`INSERT OR IGNORE INTO hidden_questions (id, hidden_at) VALUES (?, ?)`)
              .bind(id, now)
              .run();
          }
          return jsonRes({ ok: true, storedIn: 'd1' });
        }
      } catch (err) {
        return jsonRes({ error: err.message }, 500);
      }
    }

    // 4A-2. Import Batches History API (strictly admin-protected)
    if (url.pathname === '/api/import-batches') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Admin privileges required.' }, 401);
      }
      if (!env.DB) {
        return jsonRes({ ok: true, d1Connected: false, batches: [] });
      }
      try {
        await ensureD1Tables(env.DB);
        if (request.method === 'GET') {
          const rows = await env.DB.prepare(`SELECT * FROM import_batches ORDER BY created_at DESC LIMIT 100`).all();
          const batches = (rows.results || []).map((r) => ({
            id: r.id,
            title: r.title,
            categoryMode: r.category_mode,
            selectedCategories: (() => {
              try { return JSON.parse(r.selected_categories_json || '{}'); } catch (_) { return {}; }
            })(),
            totalQuestions: Number(r.total_questions || 0),
            publishedCount: Number(r.published_count || 0),
            draftCount: Number(r.draft_count || 0),
            failedCount: Number(r.failed_count || 0),
            needsReviewCount: Number(r.needs_review_count || 0),
            status: r.status || 'completed',
            failedItems: (() => {
              try { return JSON.parse(r.failed_items_json || '[]'); } catch (_) { return []; }
            })(),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }));
          return jsonRes({ ok: true, d1Connected: true, batches });
        }

        if (request.method === 'POST' || request.method === 'PUT') {
          const b = await request.json();
          const now = new Date().toISOString();
          const id = String(b.id || `batch_${Date.now().toString(36)}`);
          await env.DB.prepare(
            `INSERT OR REPLACE INTO import_batches (
              id, title, category_mode, selected_categories_json, total_questions,
              published_count, draft_count, failed_count, needs_review_count,
              status, failed_items_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id,
              String(b.title || 'Untitled Import Batch'),
              String(b.categoryMode || 'subject'),
              JSON.stringify(b.selectedCategories || {}),
              Number(b.totalQuestions || 0),
              Number(b.publishedCount || 0),
              Number(b.draftCount || 0),
              Number(b.failedCount || 0),
              Number(b.needsReviewCount || 0),
              String(b.status || 'completed'),
              JSON.stringify(Array.isArray(b.failedItems) ? b.failedItems : []),
              String(b.createdAt || now),
              now
            )
            .run();
          return jsonRes({ ok: true, id, storedIn: 'd1' });
        }

        if (request.method === 'DELETE') {
          const batchId = url.searchParams.get('id');
          if (batchId) {
            await env.DB.prepare(`DELETE FROM questions WHERE batch_id = ?`).bind(batchId).run();
            await env.DB.prepare(`DELETE FROM import_batches WHERE id = ?`).bind(batchId).run();
          }
          return jsonRes({ ok: true, storedIn: 'd1', deletedBatchId: batchId });
        }
      } catch (err) {
        return jsonRes({ error: err.message }, 500);
      }
    }

    // 4A-3. Strictly Admin-Protected Private Question Bank & Attempt Statistics
    if (url.pathname === '/api/admin/question-stats' && request.method === 'GET') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Administrator privileges required for question bank statistics.' }, 401);
      }
      if (!env.DB) {
        return jsonRes({ d1Connected: false, totalQuestions: 0, bySubject: [], byTopic: [], byDifficulty: [], studentAttempts: { totalAttempts: 0, correctAttempts: 0, wrongAttempts: 0, accuracy: 0 }, mostPractisedSubjects: [], mostPractisedTopics: [] });
      }
      try {
        await ensureD1Tables(env.DB);
        const qRows = await env.DB.prepare(
          `SELECT main_category, sub_category, subject, difficulty, approval_status FROM questions`
        ).all();
        const attRows = await env.DB.prepare(
          `SELECT main_category, subject, is_correct FROM analytics_events WHERE event_type = 'quiz_attempt' LIMIT 20000`
        ).all();

        const questionsList = qRows.results || [];
        const subjectMap = {};
        const topicMap = {};
        const diffMap = {};
        let publishedCount = 0;
        let draftCount = 0;

        for (const r of questionsList) {
          const subj = r.main_category === 'Odisha Special GK' ? 'State Special GK' : (r.main_category || 'General Knowledge');
          const topic = r.sub_category || r.subject || 'Static GK';
          const diff = r.difficulty || 'Medium';
          if (r.approval_status === 'draft') draftCount++;
          else publishedCount++;

          if (!subjectMap[subj]) subjectMap[subj] = { name: subj, count: 0, published: 0, draft: 0 };
          subjectMap[subj].count++;
          if (r.approval_status === 'draft') subjectMap[subj].draft++;
          else subjectMap[subj].published++;

          const tKey = `${subj}:::${topic}`;
          if (!topicMap[tKey]) topicMap[tKey] = { topic, subject: subj, count: 0 };
          topicMap[tKey].count++;

          diffMap[diff] = (diffMap[diff] || 0) + 1;
        }

        const attemptList = attRows.results || [];
        let totalAttempts = 0;
        let correctAttempts = 0;
        const pracSubjMap = {};
        const pracTopicMap = {};
        for (const a of attemptList) {
          totalAttempts++;
          const ok = Number(a.is_correct) === 1;
          if (ok) correctAttempts++;
          const subj = a.main_category || 'General Knowledge';
          const topic = a.subject || 'Static GK';
          if (!pracSubjMap[subj]) pracSubjMap[subj] = { name: subj, attempts: 0, correct: 0 };
          pracSubjMap[subj].attempts++;
          if (ok) pracSubjMap[subj].correct++;

          if (!pracTopicMap[topic]) pracTopicMap[topic] = { name: topic, subject: subj, attempts: 0, correct: 0 };
          pracTopicMap[topic].attempts++;
          if (ok) pracTopicMap[topic].correct++;
        }

        const wrongAttempts = Math.max(0, totalAttempts - correctAttempts);
        const accuracy = totalAttempts > 0 ? Number(((correctAttempts / totalAttempts) * 100).toFixed(2)) : 0;

        return jsonRes({
          d1Connected: true,
          totalQuestions: questionsList.length,
          publishedCount,
          draftCount,
          bySubject: Object.values(subjectMap).sort((a, b) => b.count - a.count),
          byTopic: Object.values(topicMap).sort((a, b) => b.count - a.count),
          byDifficulty: Object.entries(diffMap).map(([difficulty, count]) => ({ difficulty, count })),
          studentAttempts: { totalAttempts, correctAttempts, wrongAttempts, accuracy },
          mostPractisedSubjects: Object.values(pracSubjMap).sort((a, b) => b.attempts - a.attempts).slice(0, 10),
          mostPractisedTopics: Object.values(pracTopicMap).sort((a, b) => b.attempts - a.attempts).slice(0, 12),
        });
      } catch (err) {
        return jsonRes({ error: err.message }, 500);
      }
    }

    // 4A-4. Admin SEO IndexNow Submit & Crawlability Diagnostic
    if (url.pathname === '/api/admin/seo-submit' && request.method === 'POST') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Administrator privileges required.' }, 401);
      }
      try {
        const body = await request.json().catch(() => ({}));
        const submittedUrls = Array.isArray(body.urls) && body.urls.length
          ? body.urls.slice(0, 100)
          : ['https://gktest.io/', 'https://gktest.io/practice/', 'https://gktest.io/portal/free/', 'https://gktest.io/subjects/', 'https://gktest.io/levels/'];

        let indexNowStatus = 0;
        let indexNowOk = false;
        let indexNowNote = '';
        try {
          const inRes = await fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
              host: 'gktest.io',
              key: 'a8f4d9e2c1b7403695f2e8a1c3d4b5e6',
              keyLocation: 'https://gktest.io/a8f4d9e2c1b7403695f2e8a1c3d4b5e6.txt',
              urlList: submittedUrls,
            }),
          });
          indexNowStatus = inRes.status;
          indexNowOk = inRes.status >= 200 && inRes.status < 300;
          indexNowNote = indexNowOk
            ? `Accepted by IndexNow (HTTP ${inRes.status}) for ${submittedUrls.length} URL(s).`
            : `IndexNow returned HTTP ${inRes.status}`;
        } catch (err) {
          indexNowNote = err.message || 'IndexNow request failed';
        }

        return jsonRes({
          ok: true,
          indexNow: { ok: indexNowOk, status: indexNowStatus, note: indexNowNote },
          submittedCount: submittedUrls.length,
        });
      } catch (err) {
        return jsonRes({ error: err.message }, 500);
      }
    }

    // 4B. Student Authentication & Subscription Context Endpoints
    if (url.pathname === '/api/student/register' && request.method === 'POST') {
      try {
        const body = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        const fullName = String(body.fullName || body.name || '').trim();
        const password = String(body.password || '');
        const targetExam = String(body.targetExam || 'UPSC / State PSC').trim();
        if (!email || !email.includes('@') || !fullName || password.length < 6) {
          return jsonRes({ error: 'Valid full name, email, and password (min 6 chars) are required.' }, 400);
        }

        const now = new Date().toISOString();
        const passHash = await hashPassword(password, email);
        const studentId = `stu_${(await sha256Hex(email)).slice(0, 12)}`;

        if (env.DB) {
          await ensureD1Tables(env.DB);
          const existing = await env.DB.prepare(`SELECT id FROM student_accounts WHERE email = ?`).bind(email).first();
          if (existing) {
            return jsonRes({ error: 'An account with this email already exists. Please sign in.' }, 409);
          }
          await env.DB.prepare(
            `INSERT INTO student_accounts (id, email, full_name, target_exam, password_hash, role, created_at)
             VALUES (?, ?, ?, ?, ?, 'student', ?)`
          )
            .bind(studentId, email, fullName, targetExam, passHash, now)
            .run();
          await env.DB.prepare(
            `INSERT OR IGNORE INTO student_subscriptions (id, student_email, tier, plan_id, status, updated_at)
             VALUES (?, ?, 'free', NULL, 'active', ?)`
          )
            .bind(`sub_${studentId}`, email, now)
            .run();
        }

        const token = await signPayload(
          { id: studentId, email, name: fullName, targetExam, role: 'student', subTier: 'free', iat: Date.now() },
          getSigningSecret(env)
        );

        return jsonRes({
          ok: true,
          token,
          student: { id: studentId, email, name: fullName, targetExam, role: 'student' },
          subscription: { tier: 'free', status: 'active', expiresAt: null, planId: null },
        });
      } catch (err) {
        return jsonRes({ error: err.message || 'Registration failed' }, 500);
      }
    }

    if (url.pathname === '/api/student/login' && request.method === 'POST') {
      try {
        const body = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !password) {
          return jsonRes({ error: 'Email and password are required.' }, 400);
        }

        let student = { id: `stu_${(await sha256Hex(email)).slice(0, 12)}`, email, name: email.split('@')[0], targetExam: 'Competitive Exams' };
        let sub = { tier: 'free', status: 'active', expiresAt: null, startsAt: null, planId: null };

        if (env.DB) {
          await ensureD1Tables(env.DB);
          const row = await env.DB.prepare(`SELECT * FROM student_accounts WHERE email = ?`).bind(email).first();
          if (!row) {
            return jsonRes({ error: 'Invalid email or password.' }, 401);
          }
          const passHash = await hashPassword(password, email);
          if (row.password_hash !== passHash) {
            return jsonRes({ error: 'Invalid email or password.' }, 401);
          }
          student = { id: row.id, email: row.email, name: row.full_name, targetExam: row.target_exam };
          const subRow = await env.DB.prepare(`SELECT * FROM student_subscriptions WHERE student_email = ?`).bind(email).first();
          if (subRow) {
            const nowIso = new Date().toISOString();
            const expired = subRow.expires_at && subRow.expires_at <= nowIso;
            sub = {
              tier: subRow.tier === 'premium' && subRow.status === 'active' && !expired ? 'premium' : 'free',
              status: expired ? 'expired' : subRow.status,
              expiresAt: subRow.expires_at,
              startsAt: subRow.starts_at,
              planId: subRow.plan_id,
            };
          }
        }

        const token = await signPayload(
          {
            id: student.id,
            email: student.email,
            name: student.name,
            targetExam: student.targetExam,
            role: 'student',
            subTier: sub.tier,
            subExpiresAt: sub.expiresAt,
            subStartsAt: sub.startsAt,
            planId: sub.planId,
            iat: Date.now(),
          },
          getSigningSecret(env)
        );

        return jsonRes({ ok: true, token, student, subscription: sub });
      } catch (err) {
        return jsonRes({ error: err.message || 'Sign in failed' }, 500);
      }
    }

    if (url.pathname === '/api/student/me' && request.method === 'GET') {
      const ctx = await resolveAccessContext(request, env);
      return jsonRes({
        authenticated: ctx.isAuthenticated,
        isAdmin: ctx.isAdmin,
        isPremium: ctx.isPremium,
        tier: ctx.tier,
        student: ctx.isAuthenticated ? { email: ctx.email, name: ctx.name, targetExam: ctx.targetExam } : null,
        subscription: ctx.subscription,
      });
    }

    // 4C. Subscription Plans, Order Creation, Server-Verified Activation & Admin Subscription Management
    if (url.pathname === '/api/subscriptions/plans') {
      if (request.method === 'GET') {
        if (!env.DB) {
          return jsonRes({ d1Connected: false, plans: DEFAULT_PLANS });
        }
        await ensureD1Tables(env.DB);
        const rows = await env.DB.prepare(`SELECT * FROM subscription_plans ORDER BY duration_days ASC`).all();
        const plans = (rows.results || []).map((p) => ({
          id: p.id,
          name: p.name,
          billingCycle: p.billing_cycle,
          durationDays: Number(p.duration_days),
          priceInr: Number(p.price_inr),
          features: JSON.parse(p.features_json || '[]'),
          isActive: Boolean(p.is_active),
        }));
        return jsonRes({ d1Connected: true, plans });
      }
      if (request.method === 'POST') {
        if (!isAdminAuthorized(request, env)) {
          return jsonRes({ error: 'Unauthorized: Admin access required.' }, 401);
        }
        if (!env.DB) return jsonRes({ ok: true, d1Connected: false });
        await ensureD1Tables(env.DB);
        const body = await request.json();
        const now = new Date().toISOString();
        await env.DB.prepare(
          `INSERT INTO subscription_plans (id, name, billing_cycle, duration_days, price_inr, features_json, is_active, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, billing_cycle=excluded.billing_cycle, duration_days=excluded.duration_days,
             price_inr=excluded.price_inr, features_json=excluded.features_json, is_active=excluded.is_active, updated_at=excluded.updated_at`
        )
          .bind(
            String(body.id || `plan_${Date.now().toString(36)}`),
            String(body.name || 'Premium Plan'),
            String(body.billingCycle || 'monthly'),
            Number(body.durationDays || 30),
            Number(body.priceInr || 199),
            JSON.stringify(Array.isArray(body.features) ? body.features : []),
            body.isActive === false ? 0 : 1,
            now
          )
          .run();
        return jsonRes({ ok: true });
      }
    }

    if (url.pathname === '/api/subscriptions/create-order' && request.method === 'POST') {
      const ctx = await resolveAccessContext(request, env);
      if (!ctx.isAuthenticated) {
        return jsonRes({ error: 'Please sign in as a student before purchasing a plan.' }, 401);
      }
      const body = await request.json().catch(() => ({}));
      const planId = String(body.planId || 'plan_monthly');
      let plan = DEFAULT_PLANS.find((p) => p.id === planId) || DEFAULT_PLANS[0];
      if (env.DB) {
        await ensureD1Tables(env.DB);
        const dbPlan = await env.DB.prepare(`SELECT * FROM subscription_plans WHERE id = ? AND is_active = 1`).bind(planId).first();
        if (!dbPlan) {
          return jsonRes({ error: 'Selected subscription plan is not available.' }, 404);
        }
        plan = {
          id: dbPlan.id,
          name: dbPlan.name,
          billingCycle: dbPlan.billing_cycle,
          durationDays: Number(dbPlan.duration_days),
          priceInr: Number(dbPlan.price_inr),
        };
      }

      const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const now = new Date().toISOString();
      const orderSignature = await signPayload(
        { orderId, email: ctx.email, planId: plan.id, amountInr: plan.priceInr, durationDays: plan.durationDays, iat: Date.now() },
        getSigningSecret(env)
      );

      if (env.DB) {
        await env.DB.prepare(
          `INSERT INTO payment_transactions (id, order_id, student_email, plan_id, amount_inr, payment_method, order_signature, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
        )
          .bind(`tx_${orderId}`, orderId, ctx.email, plan.id, plan.priceInr, String(body.paymentMethod || 'upi'), orderSignature, now)
          .run();
      }

      return jsonRes({ ok: true, orderId, orderSignature, plan, email: ctx.email });
    }

    if (url.pathname === '/api/subscriptions/verify' && request.method === 'POST') {
      const ctx = await resolveAccessContext(request, env);
      if (!ctx.isAuthenticated) {
        return jsonRes({ error: 'Unauthorized: Student authentication required.' }, 401);
      }
      const body = await request.json().catch(() => ({}));
      const orderId = String(body.orderId || '');
      const orderSignature = String(body.orderSignature || '');
      const paymentReference = String(body.paymentReference || '').trim();

      const signedOrder = await verifySignedToken(orderSignature, getSigningSecret(env));
      if (!signedOrder || signedOrder.orderId !== orderId || signedOrder.email !== ctx.email) {
        return jsonRes({ error: 'Forbidden: Invalid or tampered payment order signature.' }, 403);
      }
      if (!paymentReference || paymentReference.length < 6) {
        return jsonRes({ error: 'Valid gateway payment reference is required for server verification.' }, 400);
      }

      if (env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && body.razorpaySignature) {
        const expectedSig = await signPayload({ orderId, paymentReference }, env.RAZORPAY_KEY_SECRET);
        if (!expectedSig) return jsonRes({ error: 'Payment signature mismatch' }, 403);
      }

      const nowMs = Date.now();
      const startsAt = new Date(nowMs).toISOString();
      const durationDays = Number(signedOrder.durationDays || 30);
      const expiresAt = new Date(nowMs + durationDays * 86400000).toISOString();

      if (env.DB) {
        await ensureD1Tables(env.DB);
        const tx = await env.DB.prepare(`SELECT * FROM payment_transactions WHERE order_id = ?`).bind(orderId).first();
        if (!tx || tx.student_email !== ctx.email || tx.order_signature !== orderSignature) {
          return jsonRes({ error: 'Forbidden: Payment transaction record not found on server.' }, 403);
        }
        await env.DB.prepare(
          `UPDATE payment_transactions SET status = 'verified', payment_reference = ?, verified_at = ? WHERE order_id = ?`
        )
          .bind(paymentReference, startsAt, orderId)
          .run();

        await env.DB.prepare(
          `INSERT INTO student_subscriptions (id, student_email, tier, plan_id, status, starts_at, expires_at, updated_at)
           VALUES (?, ?, 'premium', ?, 'active', ?, ?, ?)
           ON CONFLICT(student_email) DO UPDATE SET
             tier='premium', plan_id=excluded.plan_id, status='active', starts_at=excluded.starts_at, expires_at=excluded.expires_at, updated_at=excluded.updated_at`
        )
          .bind(`sub_${ctx.email}`, ctx.email, signedOrder.planId, startsAt, expiresAt, startsAt)
          .run();
      }

      const refreshedToken = await signPayload(
        {
          email: ctx.email,
          name: ctx.name,
          targetExam: ctx.targetExam,
          role: 'student',
          subTier: 'premium',
          subStartsAt: startsAt,
          subExpiresAt: expiresAt,
          planId: signedOrder.planId,
          iat: Date.now(),
        },
        getSigningSecret(env)
      );

      return jsonRes({
        ok: true,
        token: refreshedToken,
        subscription: { tier: 'premium', status: 'active', planId: signedOrder.planId, startsAt, expiresAt },
      });
    }

    // 4D. Portal Resources (Study Materials & Mock Tests) & Daily Free Usage Enforcement
    if (url.pathname === '/api/portal/settings') {
      if (request.method === 'GET') {
        if (!env.DB) return jsonRes({ d1Connected: false, settings: DEFAULT_PORTAL_SETTINGS });
        await ensureD1Tables(env.DB);
        const row = await env.DB.prepare(`SELECT value_json FROM portal_settings WHERE key = 'portal_config'`).first();
        const settings = row ? JSON.parse(row.value_json) : DEFAULT_PORTAL_SETTINGS;
        return jsonRes({ d1Connected: true, settings });
      }
      if (request.method === 'POST') {
        if (!isAdminAuthorized(request, env)) return jsonRes({ error: 'Unauthorized' }, 401);
        const body = await request.json();
        const nextSettings = {
          freeDailyLimit: Math.max(1, Number(body.freeDailyLimit || 15)),
          freeMockTestsEnabled: body.freeMockTestsEnabled !== false,
          premiumFeaturesEnabled: body.premiumFeaturesEnabled !== false,
          aiGenerationEnabled: body.aiGenerationEnabled !== false,
        };
        if (env.DB) {
          await ensureD1Tables(env.DB);
          await env.DB.prepare(
            `INSERT INTO portal_settings (key, value_json, updated_at) VALUES ('portal_config', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at`
          )
            .bind(JSON.stringify(nextSettings), new Date().toISOString())
            .run();
        }
        return jsonRes({ ok: true, settings: nextSettings });
      }
    }

    if (url.pathname === '/api/free-usage/consume' && request.method === 'POST') {
      return jsonRes({ allowed: true, unlimited: true, remaining: null, limit: null });
    }

    if (url.pathname === '/api/portal/resources') {
      if (request.method === 'GET') {
        if (!env.DB) {
          return jsonRes({ d1Connected: false, materials: [], mockTests: [] });
        }
        await ensureD1Tables(env.DB);
        const matRows = await env.DB.prepare(`SELECT * FROM study_materials ORDER BY created_at DESC LIMIT 200`).all();
        const mockRows = await env.DB.prepare(`SELECT * FROM mock_tests ORDER BY created_at DESC LIMIT 200`).all();
        const materials = matRows.results || [];
        const mockTests = (mockRows.results || []).map((m) => ({
          ...m,
          questionIds: JSON.parse(m.question_ids_json || '[]'),
        }));
        return jsonRes({
          d1Connected: true,
          materials,
          mockTests,
        });
      }

      if (request.method === 'POST') {
        if (!isAdminAuthorized(request, env)) return jsonRes({ error: 'Unauthorized' }, 401);
        if (!env.DB) return jsonRes({ ok: true, d1Connected: false });
        await ensureD1Tables(env.DB);
        const body = await request.json();
        const now = new Date().toISOString();
        if (body.kind === 'material') {
          await env.DB.prepare(
            `INSERT INTO study_materials (id, title, subject, topic, access_tier, material_type, content, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET title=excluded.title, subject=excluded.subject, topic=excluded.topic, access_tier=excluded.access_tier, content=excluded.content, updated_at=excluded.updated_at`
          )
            .bind(
              String(body.id || `mat_${Date.now().toString(36)}`),
              String(body.title),
              String(body.subject || 'General Knowledge'),
              String(body.topic || ''),
              body.accessTier === 'premium' ? 'premium' : 'free',
              String(body.materialType || 'notes'),
              String(body.content || ''),
              now,
              now
            )
            .run();
        } else if (body.kind === 'mock_test') {
          await env.DB.prepare(
            `INSERT INTO mock_tests (id, title, subject, access_tier, duration_minutes, question_ids_json, is_pyq, year_label, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET title=excluded.title, subject=excluded.subject, access_tier=excluded.access_tier, duration_minutes=excluded.duration_minutes, question_ids_json=excluded.question_ids_json`
          )
            .bind(
              String(body.id || `mock_${Date.now().toString(36)}`),
              String(body.title),
              String(body.subject || 'Advanced Mock Tests & Previous Year Papers'),
              body.accessTier === 'premium' ? 'premium' : 'free',
              Number(body.durationMinutes || 30),
              JSON.stringify(Array.isArray(body.questionIds) ? body.questionIds : []),
              body.isPyq ? 1 : 0,
              String(body.yearLabel || ''),
              now
            )
            .run();
        }
        return jsonRes({ ok: true });
      }
    }

    // 4D-bis. Unified Subject & Topic Catalog Management (Public Published GET, Admin CRUD POST/DELETE)
    if (url.pathname === '/api/portal/subjects') {
      if (request.method === 'GET') {
        const ctx = await resolveAccessContext(request, env);
        const includeDrafts = url.searchParams.get('includeDrafts') === '1' && ctx.isAdmin;
        if (!env.DB) {
          return jsonRes({ d1Connected: false, subjects: [] });
        }
        await ensureD1Tables(env.DB);
        const sql = includeDrafts
          ? `SELECT * FROM portal_subjects ORDER BY sort_order ASC, name ASC`
          : `SELECT * FROM portal_subjects WHERE status = 'published' ORDER BY sort_order ASC, name ASC`;
        const rows = await env.DB.prepare(sql).all();
        const subjects = (rows.results || []).map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          categoryGroup: s.category_group,
          icon: s.icon,
          accessLevel: s.access_level === 'premium' ? 'premium' : 'free',
          status: s.status === 'draft' ? 'draft' : 'published',
          topics: JSON.parse(s.topics_json || '[]'),
          sortOrder: Number(s.sort_order || 0),
          updatedAt: s.updated_at,
        }));
        return jsonRes({ d1Connected: true, subjects });
      }

      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Admin access required.' }, 401);
      }
      if (!env.DB) {
        return jsonRes({ ok: true, d1Connected: false });
      }
      await ensureD1Tables(env.DB);
      if (request.method === 'POST') {
        const body = await request.json();
        const id = String(body.id || `subj_${Date.now().toString(36)}`);
        const name = String(body.name || '').trim();
        if (!name) return jsonRes({ error: 'Subject name is required' }, 400);
        const description = String(body.description || '').trim();
        const categoryGroup = String(body.categoryGroup || 'Core GK & Academic');
        const icon = String(body.icon || '📚');
        const accessLevel = body.accessLevel === 'premium' ? 'premium' : 'free';
        const status = body.status === 'draft' ? 'draft' : 'published';
        const topics = Array.isArray(body.topics) ? body.topics : [];
        const sortOrder = Number(body.sortOrder || 50);
        const now = new Date().toISOString();

        await env.DB.prepare(
          `INSERT INTO portal_subjects (id, name, description, category_group, icon, access_level, status, topics_json, sort_order, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name=excluded.name, description=excluded.description, category_group=excluded.category_group,
             icon=excluded.icon, access_level=excluded.access_level, status=excluded.status,
             topics_json=excluded.topics_json, sort_order=excluded.sort_order, updated_at=excluded.updated_at`
        )
          .bind(id, name, description, categoryGroup, icon, accessLevel, status, JSON.stringify(topics), sortOrder, now)
          .run();

        if (body.previousName && body.previousName !== name) {
          await env.DB.prepare(`UPDATE questions SET main_category = ? WHERE main_category = ?`).bind(name, body.previousName).run();
          await env.DB.prepare(`UPDATE study_materials SET subject = ? WHERE subject = ?`).bind(name, body.previousName).run();
        }
        if (body.syncItemsTier) {
          await env.DB.prepare(`UPDATE questions SET access_tier = ? WHERE main_category = ?`).bind(accessLevel, name).run();
          await env.DB.prepare(`UPDATE study_materials SET access_tier = ? WHERE subject = ?`).bind(accessLevel, name).run();
        }
        return jsonRes({ ok: true });
      }

      if (request.method === 'DELETE') {
        const id = url.searchParams.get('id');
        if (id) {
          await env.DB.prepare(`DELETE FROM portal_subjects WHERE id = ?`).bind(id).run();
        }
        return jsonRes({ ok: true });
      }
    }

    // 4E. AI Question Generation Proxy (Open Access via Server Env Keys)
    if (url.pathname === '/api/ai/generate' && request.method === 'POST') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Administrator access required to create or post site questions.' }, 401);
      }
      const ctx = await resolveAccessContext(request, env);
      try {
        const body = await request.json();
        const provider = String(body.provider || 'gemini').toLowerCase();
        const apiKey =
          (provider === 'gemini' && env.GEMINI_API_KEY) ||
          (provider === 'groq' && env.GROQ_API_KEY) ||
          (provider === 'openai' && env.OPENAI_API_KEY) ||
          (provider === 'openrouter' && env.OPENROUTER_API_KEY) ||
          (ctx.isAdmin ? body.apiKey : '');

        if (!apiKey) {
          return jsonRes(
            {
              error: `Server AI API key for ${provider} is not configured in Cloudflare Workers environment.`,
              requiresClientFallback: ctx.isAdmin,
            },
            400
          );
        }

        const count = Math.min(25, Math.max(1, Number(body.count || 5)));
        const subject = String(body.subject || 'General Knowledge');
        const topic = String(body.topic || subject);
        const difficulty = String(body.difficulty || 'Moderate');
        const promptText = `Generate ${count} original multiple-choice GK questions on "${subject}" (topic: "${topic}", difficulty: "${difficulty}") for Indian competitive exams. Return STRICT JSON array: [{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"...","difficulty":"${difficulty}","subject":"${subject}"}]`;

        let rawText = '';
        if (provider === 'gemini') {
          const model = String(body.model || 'gemini-2.5-flash');
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: { temperature: 0.5, responseMimeType: 'application/json' },
              }),
            }
          );
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || 'Gemini API failed' }, res.status);
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        } else {
          const endpoint =
            provider === 'groq'
              ? 'https://api.groq.com/openai/v1/chat/completions'
              : provider === 'openrouter'
              ? 'https://openrouter.ai/api/v1/chat/completions'
              : 'https://api.openai.com/v1/chat/completions';
          const defaultModel =
            provider === 'groq' ? 'llama-3.3-70b-versatile' : provider === 'openrouter' ? 'google/gemini-2.0-flash-001' : 'gpt-4o-mini';
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: String(body.model || defaultModel),
              messages: [{ role: 'user', content: promptText }],
              temperature: 0.5,
            }),
          });
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || `${provider} API failed` }, res.status);
          rawText = data?.choices?.[0]?.message?.content || '[]';
        }

        const cleaned = rawText.replace(/```json|```/gi, '').trim();
        const parsed = JSON.parse(cleaned);
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.questions) ? parsed.questions : [];
        const saveAsDraft = body.saveForReview !== false;
        const now = new Date().toISOString();

        const formatted = list.map((q, i) => ({
          id: `ai-${Date.now().toString(36)}-${i}`,
          mainCategory: String(body.mainCategory || subject),
          subCategory: topic,
          subject: q.subject || topic,
          difficulty: q.difficulty || difficulty,
          ageGroup: 'All Ages',
          educationLevel: 'Competitive Exams',
          exam: String(body.exam || 'UPSC / SSC / Banking'),
          question: String(q.question || ''),
          options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
          correctIndex: Number(q.correctIndex || 0),
          explanation: String(q.explanation || ''),
          source: 'ai',
          generatedBy: provider,
          accessTier: 'premium',
          approvalStatus: ctx.isAdmin && !saveAsDraft ? 'approved' : 'pending',
          createdAt: now,
          updatedAt: now,
        }));

        if (env.DB && formatted.length > 0) {
          await ensureD1Tables(env.DB);
          for (const q of formatted) {
            await env.DB.prepare(
              `INSERT OR IGNORE INTO questions
               (id, main_category, sub_category, subject, difficulty, age_group, education_level, exam, question, options_json, correct_index, explanation, source, generated_by, created_at, updated_at, access_tier, approval_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'premium', ?)`
            )
              .bind(
                q.id,
                q.mainCategory,
                q.subCategory,
                q.subject,
                q.difficulty,
                q.ageGroup,
                q.educationLevel,
                q.exam,
                q.question,
                JSON.stringify(q.options),
                q.correctIndex,
                q.explanation,
                q.source,
                q.generatedBy,
                q.createdAt,
                q.updatedAt,
                q.approvalStatus
              )
              .run();
          }
        }

        return jsonRes({ ok: true, questions: formatted, submittedForReview: formatted[0]?.approvalStatus === 'pending' });
      } catch (err) {
        return jsonRes({ error: err.message || 'AI generation failed' }, 500);
      }
    }

    // 4E-2. Admin AI Grammar & Factual Answer Verification Endpoint
    if (url.pathname === '/api/ai/verify' && request.method === 'POST') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Admin access required.' }, 401);
      }
      try {
        const body = await request.json();
        const items = Array.isArray(body.questions) ? body.questions.slice(0, 15) : [];
        if (items.length === 0) {
          return jsonRes({ ok: true, results: [] });
        }

        const providerPriority = [
          String(body.provider || '').toLowerCase(),
          'gemini',
          'groq',
          'openai',
          'openrouter',
        ].filter(Boolean);
        let chosenProvider = '';
        let apiKey = '';
        for (const p of providerPriority) {
          const k =
            (p === 'gemini' && env.GEMINI_API_KEY) ||
            (p === 'groq' && env.GROQ_API_KEY) ||
            (p === 'openai' && env.OPENAI_API_KEY) ||
            (p === 'openrouter' && env.OPENROUTER_API_KEY) ||
            '';
          if (k) {
            chosenProvider = p;
            apiKey = k;
            break;
          }
        }
        if (!apiKey) {
          return jsonRes(
            { error: 'No server AI API key configured in Cloudflare environment.', requiresClientFallback: true },
            400
          );
        }

        const payloadList = items.map((it, idx) => ({
          id: it.id || it.tempId || `q-${idx}`,
          question: String(it.question || ''),
          options: Array.isArray(it.options) ? it.options.slice(0, 4) : [],
          markedCorrectIndex: it.correctIndex === null || it.correctIndex === undefined ? null : Number(it.correctIndex),
          explanation: String(it.explanation || ''),
        }));

        const promptText = `You are a senior Indian competitive exam proofreader and GK fact-checker.
Inspect each MCQ below for:
1) English grammar, spelling, punctuation, and clarity.
2) Factual answer accuracy (verify if markedCorrectIndex 0-3 is actually right; if wrong or missing, give the true index 0-3 and a crisp 1-sentence factual explanation).
Input MCQs: ${JSON.stringify(payloadList)}

Return STRICT JSON array with one entry per input item:
[{"id":"...","grammarOk":true,"grammarIssues":[],"correctedQuestion":"...","correctedOptions":["A","B","C","D"],"answerAccurate":true,"suggestedCorrectIndex":0,"factualNote":"short verification reason","suggestedExplanation":"concise explanation"}]`;

        let rawText = '';
        if (chosenProvider === 'gemini') {
          const model = String(body.model || 'gemini-2.5-flash');
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
              }),
            }
          );
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || 'Gemini verify failed' }, res.status);
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        } else {
          const endpoint =
            chosenProvider === 'groq'
              ? 'https://api.groq.com/openai/v1/chat/completions'
              : chosenProvider === 'openrouter'
              ? 'https://openrouter.ai/api/v1/chat/completions'
              : 'https://api.openai.com/v1/chat/completions';
          const defaultModel =
            chosenProvider === 'groq'
              ? 'llama-3.3-70b-versatile'
              : chosenProvider === 'openrouter'
              ? 'google/gemini-2.0-flash-001'
              : 'gpt-4o-mini';
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: String(body.model || defaultModel),
              messages: [{ role: 'user', content: promptText }],
              temperature: 0.2,
            }),
          });
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || `${chosenProvider} verify failed` }, res.status);
          rawText = data?.choices?.[0]?.message?.content || '[]';
        }

        const cleaned = rawText.replace(/```json|```/gi, '').trim();
        const parsed = JSON.parse(cleaned);
        const results = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.results) ? parsed.results : [];
        return jsonRes({ ok: true, provider: chosenProvider, results });
      } catch (err) {
        return jsonRes({ error: err.message || 'AI verification failed' }, 500);
      }
    }

    // 4E-3. Notes to Quiz Converter API (Ephemeral quiz generation for Users & Admins — zero DB writes)
    if (url.pathname === '/api/ai/notes-to-quiz' && request.method === 'POST') {
      const ctx = await resolveAccessContext(request, env);
      try {
        const body = await request.json();
        const noteText = String(body.noteText || '').trim().slice(0, 14000);
        if (noteText.length < 40) {
          return jsonRes({ error: 'Please provide at least 40 characters of notes text.' }, 400);
        }

        const providerPriority = [
          String(body.provider || '').toLowerCase(),
          'gemini',
          'groq',
          'openai',
          'openrouter',
        ].filter(Boolean);
        let chosenProvider = '';
        let apiKey = '';
        for (const p of providerPriority) {
          const k =
            (p === 'gemini' && env.GEMINI_API_KEY) ||
            (p === 'groq' && env.GROQ_API_KEY) ||
            (p === 'openai' && env.OPENAI_API_KEY) ||
            (p === 'openrouter' && env.OPENROUTER_API_KEY) ||
            (ctx.isAdmin ? body.apiKey : '') ||
            '';
          if (k) {
            chosenProvider = p;
            apiKey = k;
            break;
          }
        }

        if (!apiKey) {
          return jsonRes({ error: 'Server AI API key not configured', requiresClientFallback: true }, 400);
        }

        const count = Math.min(25, Math.max(3, Number(body.count || 10)));
        const subjectFocus = String(body.subjectFocus || '').trim();
        const difficulty = String(body.difficulty || 'Medium');
        const avoidList = Array.isArray(body.avoidQuestions)
          ? body.avoidQuestions.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 25).join('; ')
          : '';
        const promptText = `Read these student study notes and create ${count} exam-oriented multiple-choice questions with 4 options, exact correctIndex (0-3), and a clear 1-sentence explanation grounded strictly in the notes.
${subjectFocus ? `Subject/Topic Focus: ${subjectFocus}\n` : ''}Difficulty: ${difficulty}${avoidList ? `\nDO NOT repeat or paraphrase: ${avoidList}` : ''}
Study Notes:
"""
${noteText}
"""

Return STRICT JSON array:
[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]`;

        let rawText = '';
        let modelUsed = '';
        if (chosenProvider === 'gemini') {
          modelUsed = String(body.model || 'gemini-2.5-flash');
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelUsed)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
              }),
            }
          );
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || 'Gemini notes-to-quiz failed' }, res.status);
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        } else {
          const endpoint =
            chosenProvider === 'groq'
              ? 'https://api.groq.com/openai/v1/chat/completions'
              : chosenProvider === 'openrouter'
              ? 'https://openrouter.ai/api/v1/chat/completions'
              : 'https://api.openai.com/v1/chat/completions';
          modelUsed = String(
            body.model ||
              (chosenProvider === 'groq'
                ? 'llama-3.3-70b-versatile'
                : chosenProvider === 'openrouter'
                ? 'google/gemini-2.0-flash-001'
                : 'gpt-4o-mini')
          );
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: modelUsed,
              messages: [{ role: 'user', content: promptText }],
              temperature: 0.4,
            }),
          });
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || `${chosenProvider} notes-to-quiz failed` }, res.status);
          rawText = data?.choices?.[0]?.message?.content || '[]';
        }

        const cleaned = rawText.replace(/```json|```/gi, '').trim();
        const start = cleaned.indexOf('[');
        const end = cleaned.lastIndexOf(']');
        const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
        const parsed = JSON.parse(slice);
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
        const questions = list
          .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4)
          .map((q, idx) => ({
            id: `note-ai-${Date.now().toString(36)}-${idx + 1}`,
            mainCategory: subjectFocus || 'Notes Practice',
            subCategory: 'PDF Notes Quiz',
            subject: subjectFocus || 'Uploaded Notes',
            difficulty,
            question: q.question.trim(),
            options: q.options.slice(0, 4).map((o) => String(o).trim()),
            correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
            explanation: String(q.explanation || '').trim(),
            source: 'notes-converter',
            engine: 'ai',
          }));

        return jsonRes({ ok: true, engine: 'ai', provider: chosenProvider, modelUsed, questions });
      } catch (err) {
        return jsonRes({ error: err.message || 'Notes to Quiz generation failed' }, 500);
      }
    }

    // 4E-4. Admin AI Smart Bulk Formatter (Server-side fallback for unstructured/mixed raw pastes)
    if (url.pathname === '/api/ai/format-bulk' && request.method === 'POST') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Administrator access required.' }, 401);
      }
      try {
        const body = await request.json();
        const rawText = String(body.rawText || '').trim().slice(0, 14000);
        if (!rawText) {
          return jsonRes({ error: 'Raw question text is empty.' }, 400);
        }

        const providerPriority = [String(body.provider || '').toLowerCase(), 'gemini', 'groq', 'openai', 'openrouter'].filter(Boolean);
        let chosenProvider = '';
        let apiKey = '';
        for (const p of providerPriority) {
          const k =
            (p === 'gemini' && env.GEMINI_API_KEY) ||
            (p === 'groq' && env.GROQ_API_KEY) ||
            (p === 'openai' && env.OPENAI_API_KEY) ||
            (p === 'openrouter' && env.OPENROUTER_API_KEY) ||
            '';
          if (k) {
            chosenProvider = p;
            apiKey = k;
            break;
          }
        }
        if (!apiKey) {
          return jsonRes({ error: 'No server AI key configured; using deterministic formatter.', requiresManualFallback: true }, 400);
        }

        const promptText = `Clean and format these pasted MCQs into strict standard JSON array.
Rules:
1. Fix grammar, spelling, capitalization, and punctuation errors WITHOUT altering any historical dates, names, places, numbers, technical terms, or factual meaning.
2. NEVER invent missing answers or missing explanations! If the answer key is missing/unclear in the input, set "correctIndex": null. If explanation is missing, set "explanation": "".
3. Separate each question, options ["A","B","C","D"], correctIndex (0-3 or null), and optional explanation cleanly.

Input:
"""
${rawText}
"""

Return STRICT JSON array:
[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":""}]`;

        let aiText = '';
        if (chosenProvider === 'gemini') {
          const model = String(body.model || 'gemini-2.5-flash');
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
              }),
            }
          );
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || 'Gemini format failed' }, res.status);
          aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        } else {
          const endpoint =
            chosenProvider === 'groq'
              ? 'https://api.groq.com/openai/v1/chat/completions'
              : chosenProvider === 'openrouter'
              ? 'https://openrouter.ai/api/v1/chat/completions'
              : 'https://api.openai.com/v1/chat/completions';
          const defaultModel =
            chosenProvider === 'groq' ? 'llama-3.3-70b-versatile' : chosenProvider === 'openrouter' ? 'google/gemini-2.0-flash-001' : 'gpt-4o-mini';
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: String(body.model || defaultModel),
              messages: [{ role: 'user', content: promptText }],
              temperature: 0.1,
            }),
          });
          const data = await res.json();
          if (!res.ok) return jsonRes({ error: data?.error?.message || `${chosenProvider} format failed` }, res.status);
          aiText = data?.choices?.[0]?.message?.content || '[]';
        }

        const cleaned = aiText.replace(/```json|```/gi, '').trim();
        const start = cleaned.indexOf('[');
        const end = cleaned.lastIndexOf(']');
        const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
        const parsed = JSON.parse(slice);
        const list = Array.isArray(parsed) ? parsed : [];
        return jsonRes({ ok: true, provider: chosenProvider, items: list });
      } catch (err) {
        return jsonRes({ error: err.message || 'AI bulk formatting failed', requiresManualFallback: true }, 500);
      }
    }

    // 4F. Admin Subscriptions, Transactions & Student Activity Management
    if (url.pathname === '/api/admin/subscriptions') {
      if (!isAdminAuthorized(request, env)) {
        return jsonRes({ error: 'Unauthorized: Admin access required.' }, 401);
      }
      if (!env.DB) {
        return jsonRes({ d1Connected: false, subscriptions: [], transactions: [], students: [] });
      }
      await ensureD1Tables(env.DB);
      if (request.method === 'GET') {
        const subs = await env.DB.prepare(`SELECT * FROM student_subscriptions ORDER BY updated_at DESC LIMIT 500`).all();
        const txs = await env.DB.prepare(`SELECT * FROM payment_transactions ORDER BY created_at DESC LIMIT 500`).all();
        const stus = await env.DB.prepare(
          `SELECT id, email, full_name, target_exam, created_at FROM student_accounts ORDER BY created_at DESC LIMIT 500`
        ).all();
        return jsonRes({
          d1Connected: true,
          subscriptions: subs.results || [],
          transactions: txs.results || [],
          students: stus.results || [],
        });
      }
      if (request.method === 'POST') {
        const body = await request.json();
        const email = String(body.email || '').trim().toLowerCase();
        if (!email) return jsonRes({ error: 'Student email is required' }, 400);
        const now = new Date().toISOString();
        const tier = body.tier === 'premium' ? 'premium' : 'free';
        const status = body.status || (tier === 'premium' ? 'active' : 'free');
        const expiresAt = body.expiresAt || (tier === 'premium' ? new Date(Date.now() + 30 * 86400000).toISOString() : null);
        await env.DB.prepare(
          `INSERT INTO student_subscriptions (id, student_email, tier, plan_id, status, starts_at, expires_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(student_email) DO UPDATE SET
             tier=excluded.tier, plan_id=excluded.plan_id, status=excluded.status, expires_at=excluded.expires_at, updated_at=excluded.updated_at`
        )
          .bind(`sub_${email}`, email, tier, String(body.planId || 'admin_grant'), status, now, expiresAt, now)
          .run();
        return jsonRes({ ok: true });
      }
    }

    // 5. Resend Email API endpoint
    if (url.pathname === '/api/send-email' && request.method === 'POST') {
      try {
        const body = await request.json();
        const apiKey = env.RESEND_API_KEY || body.apiKey;
        if (!apiKey) {
          return new Response(
            JSON.stringify({ error: 'RESEND_API_KEY is not configured in Cloudflare or Admin settings.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            from: body.from || 'GK India Academy <onboarding@resend.dev>',
            to: body.to,
            subject: body.subject,
            html: body.html,
            reply_to: body.reply_to,
          }),
        });

        const data = await resendRes.json().catch(() => ({}));
        return new Response(JSON.stringify(data), {
          status: resendRes.status,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || 'Email dispatch failed' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Explicit Content-Type headers for SEO sitemap.xml and robots.txt
    if (url.pathname === '/sitemap.xml') {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set('Content-Type', 'application/xml; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300');
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }

    if (url.pathname === '/robots.txt') {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set('Content-Type', 'text/plain; charset=utf-8');
      return new Response(assetRes.body, { status: assetRes.status, headers });
    }

    return env.ASSETS.fetch(request);
  },
};
