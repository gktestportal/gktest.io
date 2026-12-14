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
  ]);
}

function isAdminAuthorized(request, env) {
  const token = request.headers.get('X-Admin-Auth') || '';
  const expected = env.ADMIN_ANALYTICS_TOKEN || 'gktest-admin-urmilasamal100@gmail.com';
  return token === expected;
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

    // 4. Resend Email API endpoint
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

    return env.ASSETS.fetch(request);
  },
};
