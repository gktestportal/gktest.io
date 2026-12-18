const EVENTS_KEY = 'gk_india_academy_analytics_events_v1';
const VISITOR_KEY = 'gk_india_academy_visitor_id_v1';
const STUDENTS_KEY = 'gk_india_academy_registered_refs_v1';
const GA4_CONFIG_KEY = 'gk_india_academy_ga4_v1';
const META_CACHE_KEY = 'gk_india_academy_edge_meta_v1';
const CONSENT_KEY = 'gk_india_academy_consent_v1';

export const DEFAULT_GA4_ID = 'G-6R8N7FLQ8Z';

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

export function getVisitorId() {
  if (typeof window === 'undefined') return 'ssr';
  let vid = localStorage.getItem(VISITOR_KEY);
  if (!vid) {
    vid = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(VISITOR_KEY, vid);
  }
  return vid;
}

export function anonymizeRef(emailOrId = '') {
  const s = String(emailOrId || '').trim().toLowerCase();
  if (!s) return getVisitorId();
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return 'stu-' + (hash >>> 0).toString(36);
}

export function sanitizeAlias(name = '') {
  const clean = String(name || '').trim().split(/\s+/)[0];
  return clean ? clean.slice(0, 22) : 'Aspirant';
}

export function detectDeviceBrowser() {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = (navigator.userAgent || '').toLowerCase();
  if (/(ipad|tablet|playbook|silk)|(android(?!.*mobile))/.test(ua)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(ua)) return 'Mobile';
  return 'Desktop';
}

export function detectTrafficSourceBrowser() {
  if (typeof document === 'undefined') return 'Direct';
  const params = new URLSearchParams(window.location.search || '');
  const utm = (params.get('utm_source') || '').toLowerCase();
  const ref = (document.referrer || '').toLowerCase();
  const combined = `${utm} ${ref}`.trim();
  if (!combined) return 'Direct';
  if (combined.includes('google') || combined.includes('bing') || combined.includes('duckduckgo') || combined.includes('yahoo')) {
    return 'Google';
  }
  if (
    combined.includes('youtube') ||
    combined.includes('facebook') ||
    combined.includes('instagram') ||
    combined.includes('twitter') ||
    combined.includes('x.com') ||
    combined.includes('t.me') ||
    combined.includes('linkedin') ||
    combined.includes('whatsapp')
  ) {
    return 'Social Media';
  }
  if (ref && typeof window !== 'undefined' && ref.includes(window.location.hostname)) {
    return 'Direct';
  }
  return 'Referral';
}

export function getGa4Config() {
  if (typeof window === 'undefined') return { measurementId: DEFAULT_GA4_ID };
  const stored = safeJsonParse(localStorage.getItem(GA4_CONFIG_KEY), null);
  if (stored && typeof stored.measurementId === 'string') {
    if (stored.disabled) return { measurementId: '', disabled: true };
    return { measurementId: stored.measurementId.trim() || DEFAULT_GA4_ID };
  }
  return { measurementId: DEFAULT_GA4_ID };
}

export function saveGa4Config(cfg) {
  if (typeof window === 'undefined') return;
  const id = (cfg.measurementId || '').trim();
  localStorage.setItem(
    GA4_CONFIG_KEY,
    JSON.stringify({ measurementId: id, disabled: id === '' })
  );
}

export function isDntEnabled() {
  if (typeof navigator === 'undefined') return false;
  return (
    navigator.doNotTrack === '1' ||
    (typeof window !== 'undefined' && window.doNotTrack === '1') ||
    navigator.globalPrivacyControl === true
  );
}

export function getAnalyticsConsent() {
  if (typeof window === 'undefined') return null;
  const val = localStorage.getItem(CONSENT_KEY);
  if (val === 'granted' || val === 'denied') return val;
  return null;
}

export function setAnalyticsConsent(status) {
  if (typeof window === 'undefined') return;
  const clean = status === 'granted' ? 'granted' : 'denied';
  localStorage.setItem(CONSENT_KEY, clean);
  if (typeof window.gtag === 'function') {
    try {
      window.gtag('consent', 'update', {
        analytics_storage: clean,
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
    } catch (_) {}
  }
}

export function ensureGtagInitialized() {
  if (typeof window === 'undefined') return false;
  if (window.location.pathname.startsWith('/admin')) return false;
  const cfg = getGa4Config();
  if (!cfg.measurementId) return false;

  if (!window.__gktestGaLoaded) {
    window.__gktestGaLoaded = true;
    const existingConsent = getAnalyticsConsent();
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };

    window.gtag('consent', 'default', {
      analytics_storage: existingConsent === 'granted' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500,
    });

    window.gtag('js', new Date());
    window.gtag('config', cfg.measurementId, {
      send_page_view: false,
      anonymize_ip: true,
    });

    if (typeof document !== 'undefined' && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.measurementId)}`;
      document.head.appendChild(script);
    }
  }
  return true;
}

function dispatchGa4Event(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  const consent = getAnalyticsConsent();
  if (consent !== 'granted') return;
  ensureGtagInitialized();
  if (typeof window.gtag === 'function') {
    try {
      const cfg = getGa4Config();
      if (!cfg.measurementId) return;
      window.gtag('event', eventName, {
        send_to: cfg.measurementId,
        ...params,
      });
    } catch (_) {}
  }
}

async function resolveEdgeMeta() {
  if (typeof window === 'undefined') return { country: 'Unknown', device: 'Desktop' };
  const cached = safeJsonParse(sessionStorage.getItem(META_CACHE_KEY), null);
  if (cached) return cached;
  const fallback = { country: 'Local / Direct', device: detectDeviceBrowser() };
  try {
    const res = await fetch('/api/analytics/meta');
    if (res.ok) {
      const data = await res.json();
      const meta = {
        country: data.country || 'Unknown',
        device: data.device || detectDeviceBrowser(),
      };
      sessionStorage.setItem(META_CACHE_KEY, JSON.stringify(meta));
      return meta;
    }
  } catch (_) {}
  return fallback;
}

function getLocalEvents() {
  if (typeof window === 'undefined') return [];
  return safeJsonParse(localStorage.getItem(EVENTS_KEY), []);
}

function saveLocalEvents(events) {
  if (typeof window === 'undefined') return;
  try {
    // Keep up to 5000 most recent real events in localStorage
    const trimmed = events.slice(-5000);
    localStorage.setItem(EVENTS_KEY, JSON.stringify(trimmed));
  } catch (_) {}
}

export async function recordAnalyticsEvent(payload) {
  if (typeof window === 'undefined') return null;

  const visitorId = getVisitorId();
  const meta = await resolveEdgeMeta();
  const createdAt = new Date().toISOString();

  // Read optional student alias without ever storing private email in analytics
  const stuRaw = safeJsonParse(localStorage.getItem('gk_india_academy_student_v1'), null);
  const studentRef = payload.studentRef || (stuRaw?.email ? anonymizeRef(stuRaw.email) : visitorId);
  const studentLabel = payload.studentLabel || (stuRaw?.name ? sanitizeAlias(stuRaw.name) : `Learner-${visitorId.slice(-4)}`);

  const eventObj = {
    dedupeKey: payload.dedupeKey || `${payload.eventType}-${visitorId}-${Date.now()}`,
    eventType: payload.eventType,
    visitorId,
    studentRef,
    studentLabel,
    path: payload.path || window.location.pathname || '/',
    pageTitle: payload.pageTitle || document.title || '',
    source: payload.source || detectTrafficSourceBrowser(),
    country: meta.country,
    device: meta.device,
    subject: payload.subject || null,
    mainCategory: payload.mainCategory || null,
    difficulty: payload.difficulty || null,
    questionId: payload.questionId || null,
    isCorrect: payload.isCorrect === undefined ? null : Boolean(payload.isCorrect),
    scoreDelta: Number(payload.scoreDelta || 0),
    answeredCount: Number(payload.answeredCount || 0),
    totalQuestions: Number(payload.totalQuestions || 0),
    createdAt,
  };

  // Deduplicate strictly before saving locally
  const existing = getLocalEvents();
  if (existing.some((e) => e.dedupeKey === eventObj.dedupeKey)) {
    return null;
  }
  saveLocalEvents([...existing, eventObj]);

  // Send to Cloudflare Worker / D1 endpoint cleanly (fire & forget)
  fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...eventObj,
      referrer: document.referrer || '',
      targetExam: payload.targetExam || undefined,
    }),
  }).catch(() => {});

  return eventObj;
}

export function trackPageView(path, pageTitle, { forceGa = false } = {}) {
  if (typeof window === 'undefined') return;
  const rawPath = path || window.location.pathname || '/';
  const cleanPath = String(rawPath).split('?')[0] || '/';
  if (cleanPath.startsWith('/admin')) return;

  const visitorId = getVisitorId();
  const bucket = Math.floor(Date.now() / 15000);
  const dedupeKey = `pv-${visitorId}-${cleanPath}-${bucket}`;

  recordAnalyticsEvent({
    eventType: 'page_view',
    path: cleanPath,
    pageTitle: pageTitle || document.title,
    dedupeKey,
  });

  // Strict GA4 duplicate-event guard across React StrictMode & rapid clicks
  const gaWindowKey = `${cleanPath}|${Math.floor(Date.now() / 4000)}`;
  if (!forceGa && window.__gktestLastGaPv === gaWindowKey) {
    return;
  }
  if (getAnalyticsConsent() === 'granted') {
    window.__gktestLastGaPv = gaWindowKey;
    dispatchGa4Event('page_view', {
      page_path: cleanPath,
      page_location: window.location.href,
      page_title: pageTitle || document.title,
    });
  }
}

export function trackQuizStart({ mainCategory, subject, totalQuestions = 1 }) {
  if (typeof window === 'undefined') return;
  const visitorId = getVisitorId();
  const bucket = Math.floor(Date.now() / 10000);
  recordAnalyticsEvent({
    eventType: 'quiz_start',
    mainCategory: mainCategory || 'General Knowledge',
    subject: subject || 'Mixed GK',
    totalQuestions,
    dedupeKey: `qs-${visitorId}-${mainCategory || 'all'}-${bucket}`,
  });
  dispatchGa4Event('quiz_start', { category: mainCategory, subject });
}

export function trackQuizAttempt({ question, isCorrect, scoreDelta, cycle = 1 }) {
  if (typeof window === 'undefined' || !question) return;
  const visitorId = getVisitorId();
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  recordAnalyticsEvent({
    eventType: 'quiz_attempt',
    questionId: question.id,
    mainCategory: question.mainCategory || 'General Knowledge',
    subject: question.subCategory || question.subject || 'Static GK',
    difficulty: question.difficulty || 'Medium',
    isCorrect,
    scoreDelta,
    dedupeKey: `qa-${visitorId}-${question.id}-c${cycle}-${uniqueSuffix}`,
  });
  dispatchGa4Event('quiz_attempt', {
    question_id: question.id,
    category: question.mainCategory,
    cycle,
    is_correct: isCorrect,
  });
}

export function trackQuizComplete({ mode = 'sprint', answeredCount, correctCount, scoreDelta, mainCategory = 'Mixed GK' }) {
  if (typeof window === 'undefined') return;
  const visitorId = getVisitorId();
  recordAnalyticsEvent({
    eventType: 'quiz_complete',
    mainCategory,
    subject: mode === 'sprint' ? '1-Minute Rapid Sprint' : mainCategory,
    answeredCount,
    totalQuestions: answeredCount,
    scoreDelta,
    isCorrect: correctCount > 0,
    dedupeKey: `qc-${visitorId}-${mode}-${Date.now()}`,
  });
  dispatchGa4Event('quiz_complete', { mode, answered_count: answeredCount, score: scoreDelta });
}

export function trackStudentRegistration({ name, email, targetExam }) {
  if (typeof window === 'undefined' || !email) return;
  const studentRef = anonymizeRef(email);
  const studentLabel = sanitizeAlias(name);

  // Track unique local student registry (no password or PII saved in analytics registry)
  const regs = safeJsonParse(localStorage.getItem(STUDENTS_KEY), []);
  if (!regs.some((r) => r.studentRef === studentRef)) {
    regs.push({
      studentRef,
      displayName: studentLabel,
      targetExam: targetExam || 'Competitive Exams',
      createdAt: new Date().toISOString(),
    });
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(regs));
  }

  recordAnalyticsEvent({
    eventType: 'student_register',
    studentRef,
    studentLabel,
    targetExam: targetExam || 'Competitive Exams',
    dedupeKey: `reg-${studentRef}`,
  });
  dispatchGa4Event('sign_up', { method: 'free_account' });
}

export function getDateRangeBounds(preset, customFrom = '', customTo = '') {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (preset === 'today') {
    return { from: startOfToday, to: endOfToday, label: 'Today' };
  }
  if (preset === 'yesterday') {
    const f = new Date(startOfToday);
    f.setDate(f.getDate() - 1);
    const t = new Date(endOfToday);
    t.setDate(t.getDate() - 1);
    return { from: f, to: t, label: 'Yesterday' };
  }
  if (preset === '7d') {
    const f = new Date(startOfToday);
    f.setDate(f.getDate() - 6);
    return { from: f, to: endOfToday, label: 'Last 7 Days' };
  }
  if (preset === '30d') {
    const f = new Date(startOfToday);
    f.setDate(f.getDate() - 29);
    return { from: f, to: endOfToday, label: 'Last 30 Days' };
  }
  if (preset === '90d') {
    const f = new Date(startOfToday);
    f.setDate(f.getDate() - 89);
    return { from: f, to: endOfToday, label: 'Last 90 Days' };
  }
  if (preset === 'year') {
    const f = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return { from: f, to: endOfToday, label: `This Year (${now.getFullYear()})` };
  }
  // Custom range
  const f = customFrom ? new Date(`${customFrom}T00:00:00`) : new Date(startOfToday.getTime() - 6 * 86400000);
  const t = customTo ? new Date(`${customTo}T23:59:59.999`) : endOfToday;
  return {
    from: Number.isNaN(f.getTime()) ? startOfToday : f,
    to: Number.isNaN(t.getTime()) ? endOfToday : t,
    label: `${customFrom || 'Start'} to ${customTo || 'Today'}`,
  };
}

function getLocalDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeTrackedPath(rawPath = '') {
  const base = String(rawPath || '').split('?')[0].split('#')[0].trim();
  if (!base || base.startsWith('/admin')) return null;
  const cleaned = base.replace(/\/{2,}/g, '/');
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function formatHourSlot(h) {
  const hh = String(h).padStart(2, '0');
  const nextHh = String((h + 1) % 24).padStart(2, '0');
  const ampm = h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`;
  return {
    shortLabel: ampm,
    rangeLabel: `${hh}:00–${nextHh}:00`,
  };
}

export function computeHourlyDailyTraffic(events = [], targetDateStr = '') {
  const resolvedDateStr = targetDateStr || getLocalDateKey(new Date());
  const buckets = Array.from({ length: 24 }, (_, h) => {
    const slot = formatHourSlot(h);
    return {
      hour: h,
      shortLabel: slot.shortLabel,
      rangeLabel: slot.rangeLabel,
      visitorsSet: new Set(),
      pageViews: 0,
    };
  });

  for (const e of events || []) {
    if (!e?.createdAt) continue;
    const d = new Date(e.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (getLocalDateKey(d) !== resolvedDateStr) continue;
    const h = d.getHours();
    if (h < 0 || h > 23) continue;
    if (e.visitorId) buckets[h].visitorsSet.add(e.visitorId);
    if (e.eventType === 'page_view') buckets[h].pageViews += 1;
  }

  const cumulativeVisitorsSet = new Set();
  let runningViews = 0;
  let prevCumVisitors = 0;
  let peakHour = buckets[0];
  let latestActiveHour = null;
  let latestHourIncrease = 0;

  const hours = buckets.map((b) => {
    for (const vid of b.visitorsSet) cumulativeVisitorsSet.add(vid);
    runningViews += b.pageViews;
    const cumVisitors = cumulativeVisitorsSet.size;
    const newUniqueInHour = Math.max(0, cumVisitors - prevCumVisitors);
    const hourlyVisitors = b.visitorsSet.size;

    if (hourlyVisitors > peakHour.visitorsSet.size) {
      peakHour = b;
    }
    if (hourlyVisitors > 0 || b.pageViews > 0) {
      latestActiveHour = b;
      latestHourIncrease = newUniqueInHour;
    }
    prevCumVisitors = cumVisitors;

    return {
      hour: b.hour,
      shortLabel: b.shortLabel,
      rangeLabel: b.rangeLabel,
      visitors: hourlyVisitors,
      pageViews: b.pageViews,
      newVisitors: newUniqueInHour,
      cumulativeVisitors: cumVisitors,
      cumulativeViews: runningViews,
    };
  });

  const totalVisitorsDay = cumulativeVisitorsSet.size;
  return {
    dateStr: resolvedDateStr,
    hours,
    totalVisitorsDay,
    totalViewsDay: runningViews,
    peakHourLabel: totalVisitorsDay > 0 ? `${peakHour.rangeLabel} (${peakHour.shortLabel})` : '—',
    peakVisitors: peakHour.visitorsSet.size,
    latestActiveHourLabel: latestActiveHour ? `${latestActiveHour.rangeLabel} (${latestActiveHour.shortLabel})` : '—',
    latestHourIncrease,
    increasingStatus:
      totalVisitorsDay === 0
        ? 'No traffic yet for this date'
        : latestHourIncrease > 0
        ? `+${latestHourIncrease} new visitor${latestHourIncrease === 1 ? '' : 's'} in latest active hour (Increasing ↑)`
        : `Repeat visits active • ${totalVisitorsDay} total unique visitors today`,
  };
}

function getBucketKey(isoDate, granularity) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  if (granularity === 'yearly') return `${y}`;
  if (granularity === 'monthly') return `${y}-${m}`;
  if (granularity === 'weekly') {
    const startOfWeek = new Date(d);
    startOfWeek.setDate(d.getDate() - d.getDay());
    return `Wk ${String(startOfWeek.getMonth() + 1).padStart(2, '0')}/${String(startOfWeek.getDate()).padStart(2, '0')}`;
  }
  return `${m}-${day}`;
}

export async function fetchAndComputeAnalytics({
  preset = '7d',
  customFrom = '',
  customTo = '',
  granularity = 'daily',
  hourlyDate = '',
  adminEmail = '',
}) {
  const { from, to, label } = getDateRangeBounds(preset, customFrom, customTo);
  const fromIso = from.toISOString();
  const toIso = to.toISOString();

  const resolvedHourlyDate = hourlyDate || getLocalDateKey(new Date());
  const dayStart = new Date(`${resolvedHourlyDate}T00:00:00`);
  const dayEnd = new Date(`${resolvedHourlyDate}T23:59:59.999`);
  const dayStartIso = Number.isNaN(dayStart.getTime()) ? fromIso : dayStart.toISOString();
  const dayEndIso = Number.isNaN(dayEnd.getTime()) ? toIso : dayEnd.toISOString();
  const fetchFromIso = dayStartIso < fromIso ? dayStartIso : fromIso;
  const fetchToIso = dayEndIso > toIso ? dayEndIso : toIso;

  let d1Connected = false;
  let remoteEvents = [];
  let totalStudentsRemote = 0;
  let dbError = '';

  try {
    const res = await fetch(
      `/api/analytics/events?from=${encodeURIComponent(fetchFromIso)}&to=${encodeURIComponent(fetchToIso)}`,
      { headers: { 'X-Admin-Auth': `gktest-admin-${adminEmail}` } }
    );
    if (res.ok) {
      const data = await res.json();
      d1Connected = Boolean(data.d1Connected);
      remoteEvents = Array.isArray(data.events) ? data.events : [];
      totalStudentsRemote = Number(data.totalStudentsAllTime || 0);
    }
  } catch (err) {
    dbError = err.message || '';
  }

  const localAll = getLocalEvents();
  const localRegsAll = safeJsonParse(localStorage.getItem(STUDENTS_KEY), []);

  // Merge D1 + local store deduplicated strictly by dedupeKey for combined window & range window
  const combinedKeyMap = new Map();
  for (const e of localAll) {
    if (e && e.dedupeKey && e.createdAt >= fetchFromIso && e.createdAt <= fetchToIso) {
      combinedKeyMap.set(e.dedupeKey, e);
    }
  }
  for (const e of remoteEvents) {
    if (e && e.dedupeKey) {
      combinedKeyMap.set(e.dedupeKey, { ...e, isCorrect: e.isCorrect === 1 || e.isCorrect === true });
    }
  }
  const allWindowEvents = Array.from(combinedKeyMap.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const events = allWindowEvents.filter((e) => e.createdAt >= fromIso && e.createdAt <= toIso);

  // Real-time active visitors (activity in last 5 minutes across all local/remote recent events)
  const fiveMinsAgo = Date.now() - 5 * 60 * 1000;
  const recentSet = new Set();
  for (const e of [...localAll, ...remoteEvents]) {
    const t = new Date(e.createdAt).getTime();
    if (!Number.isNaN(t) && t >= fiveMinsAgo) {
      recentSet.add(e.visitorId);
    }
  }

  const pageViews = events.filter((e) => e.eventType === 'page_view');
  const quizStarts = events.filter((e) => e.eventType === 'quiz_start');
  const quizAttempts = events.filter((e) => e.eventType === 'quiz_attempt');
  const quizCompletes = events.filter((e) => e.eventType === 'quiz_complete');
  const regEvents = events.filter((e) => e.eventType === 'student_register');

  // All-time registered students (merged remote + local deduplicated)
  const allRegRefs = new Set(localRegsAll.map((r) => r.studentRef));
  for (const e of localAll) {
    if (e.eventType === 'student_register' && e.studentRef) allRegRefs.add(e.studentRef);
  }
  const totalRegisteredStudents = Math.max(totalStudentsRemote, allRegRefs.size);

  const uniqueVisitorsSet = new Set(events.map((e) => e.visitorId).filter(Boolean));
  const activeLearnersSet = new Set(
    [...quizAttempts, ...quizCompletes].map((e) => e.studentRef || e.visitorId).filter(Boolean)
  );

  const correctAttempts = quizAttempts.filter((e) => e.isCorrect === true).length;
  const incorrectAttempts = quizAttempts.filter((e) => e.isCorrect === false).length;
  const totalAttemptsCount = quizAttempts.length;
  const avgScorePercent = totalAttemptsCount > 0 ? Math.round((correctAttempts / totalAttemptsCount) * 100) : 0;
  const incorrectPercent = totalAttemptsCount > 0 ? Math.round((incorrectAttempts / totalAttemptsCount) * 100) : 0;

  // Unanswered starts = quiz_start events in sessions that produced fewer attempts than started, floored at 0
  const unansweredStarts = Math.max(0, quizStarts.length - quizAttempts.length);
  const completionRate =
    quizStarts.length > 0
      ? Math.min(100, Math.round(((quizCompletes.length + (quizAttempts.length > 0 ? 1 : 0)) / quizStarts.length) * 100))
      : quizAttempts.length > 0
        ? 100
        : 0;

  // Time-series aggregation
  const seriesMap = new Map();
  function ensureBucket(key) {
    if (!seriesMap.has(key)) {
      seriesMap.set(key, {
        label: key,
        visitorsSet: new Set(),
        pageViews: 0,
        registrations: 0,
        attempts: 0,
        correct: 0,
        incorrect: 0,
        activeLearnersSet: new Set(),
      });
    }
    return seriesMap.get(key);
  }

  for (const e of events) {
    const key = getBucketKey(e.createdAt, granularity);
    const b = ensureBucket(key);
    b.visitorsSet.add(e.visitorId);
    if (e.eventType === 'page_view') b.pageViews += 1;
    if (e.eventType === 'student_register') b.registrations += 1;
    if (e.eventType === 'quiz_attempt') {
      b.attempts += 1;
      if (e.isCorrect) b.correct += 1;
      else b.incorrect += 1;
      b.activeLearnersSet.add(e.studentRef || e.visitorId);
    }
  }

  const timeSeries = Array.from(seriesMap.values()).map((b) => ({
    label: b.label,
    visitors: b.visitorsSet.size,
    pageViews: b.pageViews,
    registrations: b.registrations,
    attempts: b.attempts,
    correct: b.correct,
    incorrect: b.incorrect,
    activeLearners: b.activeLearnersSet.size,
  }));

  // Breakdowns (Sources, Devices, Countries, Pages, Subjects, Difficulty, Learners)
  function tallyMap(items, getKey) {
    const map = new Map();
    for (const item of items) {
      const k = getKey(item) || 'Unknown';
      map.set(k, (map.get(k) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  // Deduplicate visitor-level attributes by visitorId for devices, countries, sources
  const visitorMeta = new Map();
  for (const e of events) {
    if (!visitorMeta.has(e.visitorId)) {
      visitorMeta.set(e.visitorId, { source: e.source, device: e.device, country: e.country });
    }
  }
  const uniqueMetaList = Array.from(visitorMeta.values());

  const trafficSources = ['Google', 'Direct', 'Social Media', 'Referral'].map((src) => ({
    name: src,
    count: uniqueMetaList.filter((m) => m.source === src).length,
  }));
  const devices = tallyMap(uniqueMetaList, (m) => m.device);
  const countries = tallyMap(uniqueMetaList, (m) => m.country);
  const pageMap = new Map();
  for (const e of pageViews) {
    const cleanPath = normalizeTrackedPath(e.path);
    if (!cleanPath) continue;
    if (!pageMap.has(cleanPath)) {
      pageMap.set(cleanPath, { name: cleanPath, count: 0, visitorsSet: new Set() });
    }
    const entry = pageMap.get(cleanPath);
    entry.count += 1;
    if (e.visitorId) entry.visitorsSet.add(e.visitorId);
  }
  const topPages = Array.from(pageMap.values())
    .map((p) => ({ name: p.name, count: p.count, uniqueVisitors: p.visitorsSet.size }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  const hourlyDailyTraffic = computeHourlyDailyTraffic(allWindowEvents, resolvedHourlyDate);

  // Subject & Category performance
  const subjectMap = new Map();
  const categoryCounts = new Map();
  const difficultyMap = new Map();
  const questionMap = new Map();
  const learnerMap = new Map();

  for (const e of quizAttempts) {
    const subj = e.subject || e.mainCategory || 'Static GK';
    const cat = e.mainCategory || 'General Knowledge';
    const diff = e.difficulty || 'Medium';
    const qId = e.questionId || 'unknown';
    const lr = e.studentRef || e.visitorId;

    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);

    if (!subjectMap.has(subj)) subjectMap.set(subj, { name: subj, category: cat, attempts: 0, correct: 0, incorrect: 0 });
    const sObj = subjectMap.get(subj);
    sObj.attempts += 1;
    if (e.isCorrect) sObj.correct += 1;
    else sObj.incorrect += 1;

    if (!difficultyMap.has(diff)) difficultyMap.set(diff, { name: diff, attempts: 0, correct: 0 });
    const dObj = difficultyMap.get(diff);
    dObj.attempts += 1;
    if (e.isCorrect) dObj.correct += 1;

    questionMap.set(qId, (questionMap.get(qId) || 0) + 1);

    if (!learnerMap.has(lr)) {
      learnerMap.set(lr, {
        ref: lr,
        label: e.studentLabel || `Learner-${lr.slice(-4)}`,
        attempts: 0,
        correct: 0,
        points: 0,
      });
    }
    const lObj = learnerMap.get(lr);
    lObj.attempts += 1;
    if (e.isCorrect) lObj.correct += 1;
    lObj.points += Number(e.scoreDelta || 0);
  }

  const subjectStats = Array.from(subjectMap.values())
    .map((s) => ({ ...s, avgScore: s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0 }))
    .sort((a, b) => b.attempts - a.attempts);

  const popularCategories = Array.from(categoryCounts.entries())
    .map(([name, attempts]) => ({ name, attempts }))
    .sort((a, b) => b.attempts - a.attempts);

  const difficultyStats = Array.from(difficultyMap.values()).map((d) => ({
    ...d,
    accuracy: d.attempts > 0 ? Math.round((d.correct / d.attempts) * 100) : 0,
  }));

  const activeLearnersList = Array.from(learnerMap.values())
    .map((l) => ({ ...l, accuracy: l.attempts > 0 ? Math.round((l.correct / l.attempts) * 100) : 0 }))
    .sort((a, b) => b.attempts - a.attempts)
    .slice(0, 10);

  const popularQuestionIds = Array.from(questionMap.entries())
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const ga4Cfg = getGa4Config();

  return {
    meta: {
      rangeLabel: label,
      fromIso,
      toIso,
      granularity,
      lastUpdated: new Date().toISOString(),
      d1Connected,
      dbError,
      ga4Configured: Boolean(ga4Cfg.measurementId),
      ga4MeasurementId: ga4Cfg.measurementId || '',
      eventCountInRange: events.length,
    },
    overview: {
      totalVisitors: uniqueVisitorsSet.size,
      totalPageViews: pageViews.length,
      uniqueVisitors: uniqueVisitorsSet.size,
      realtimeActiveVisitors: recentSet.size,
      registeredStudents: totalRegisteredStudents,
      newRegistrations: regEvents.length,
      activeStudents: activeLearnersSet.size,
      totalQuizAttempts: totalAttemptsCount,
      avgQuizScore: avgScorePercent,
      completionRate,
      correctAttempts,
      incorrectAttempts,
      incorrectPercent,
      unansweredStarts,
      quizStartsCount: quizStarts.length,
    },
    timeSeries,
    trafficSources,
    devices,
    countries,
    topPages,
    hourlyDailyTraffic,
    subjectStats,
    popularCategories,
    difficultyStats,
    activeLearnersList,
    popularQuestionIds,
  };
}

export async function deleteTrackedPagePath(targetPath, adminEmail = '') {
  if (typeof window === 'undefined' || !targetPath) return { deleted: false };
  try {
    const existing = getLocalEvents();
    const filtered = existing.filter((e) => {
      if (e.eventType !== 'page_view') return true;
      return normalizeTrackedPath(e.path) !== targetPath && String(e.path || '') !== String(targetPath);
    });
    saveLocalEvents(filtered);
  } catch (_) {}

  try {
    const res = await fetch(`/api/analytics/events?path=${encodeURIComponent(targetPath)}`, {
      method: 'DELETE',
      headers: adminEmail ? { 'X-Admin-Auth': `gktest-admin-${adminEmail}` } : {},
    });
    if (res.ok) return await res.json();
  } catch (_) {}
  return { deleted: true };
}

export async function resetAllVisitedPages(adminEmail = '') {
  if (typeof window === 'undefined') return { deleted: false };
  try {
    const existing = getLocalEvents();
    saveLocalEvents(existing.filter((e) => e.eventType !== 'page_view'));
  } catch (_) {}

  try {
    const res = await fetch(`/api/analytics/events?mode=reset_pages`, {
      method: 'DELETE',
      headers: adminEmail ? { 'X-Admin-Auth': `gktest-admin-${adminEmail}` } : {},
    });
    if (res.ok) return await res.json();
  } catch (_) {}
  return { deleted: true };
}

export async function recreateMostVisitedPages(adminEmail = '') {
  if (typeof window === 'undefined') return { recreated: false };
  try {
    const existing = getLocalEvents();
    const rebuilt = [];
    for (const e of existing) {
      if (e.eventType !== 'page_view') {
        rebuilt.push(e);
        continue;
      }
      const cleanPath = normalizeTrackedPath(e.path);
      if (cleanPath) {
        rebuilt.push({ ...e, path: cleanPath });
      }
    }
    saveLocalEvents(rebuilt);
  } catch (_) {}

  try {
    const res = await fetch(`/api/analytics/events?mode=recreate_pages`, {
      method: 'DELETE',
      headers: adminEmail ? { 'X-Admin-Auth': `gktest-admin-${adminEmail}` } : {},
    });
    if (res.ok) return await res.json();
  } catch (_) {}
  return { recreated: true };
}

export function exportAnalyticsCsv(summary) {
  if (!summary) return;
  const rows = [
    ['GKTest Academy Analytics Report'],
    ['Date Range', summary.meta.rangeLabel],
    ['Data Source', summary.meta.d1Connected ? 'Cloudflare D1 Database + Event Store' : 'Event Store (Local)'],
    ['Last Updated', summary.meta.lastUpdated],
    [],
    ['Metric', 'Value'],
    ['Total Website Visitors', summary.overview.totalVisitors],
    ['Total Page Views', summary.overview.totalPageViews],
    ['Unique Visitors', summary.overview.uniqueVisitors],
    ['Real-Time Active Visitors (5m)', summary.overview.realtimeActiveVisitors],
    ['Total Registered Students', summary.overview.registeredStudents],
    ['New Registrations (Range)', summary.overview.newRegistrations],
    ['Active Learners (Range)', summary.overview.activeStudents],
    ['Total Quiz Attempts', summary.overview.totalQuizAttempts],
    ['Average Quiz Score (%)', `${summary.overview.avgQuizScore}%`],
    ['Quiz Completion Rate (%)', `${summary.overview.completionRate}%`],
    [],
    ['Time Bucket', 'Visitors', 'Page Views', 'Registrations', 'Quiz Attempts', 'Correct', 'Incorrect'],
    ...summary.timeSeries.map((r) => [r.label, r.visitors, r.pageViews, r.registrations, r.attempts, r.correct, r.incorrect]),
    [],
    ['Hourly Daily Traffic', summary.hourlyDailyTraffic?.dateStr || 'Today'],
    ['Hour Slot', 'Hourly Visitors', 'Hourly Page Views', 'New Visitors Added', 'Cumulative Day Visitors'],
    ...(summary.hourlyDailyTraffic?.hours || []).map((hr) => [
      hr.rangeLabel,
      hr.visitors,
      hr.pageViews,
      hr.newVisitors,
      hr.cumulativeVisitors,
    ]),
    [],
    ['Subject', 'Main Category', 'Attempts', 'Correct', 'Incorrect', 'Avg Score (%)'],
    ...summary.subjectStats.map((s) => [s.name, s.category, s.attempts, s.correct, s.incorrect, `${s.avgScore}%`]),
    [],
    ['Traffic Source', 'Unique Visitors'],
    ...summary.trafficSources.map((s) => [s.name, s.count]),
    [],
    ['Device', 'Unique Visitors'],
    ...summary.devices.map((d) => [d.name, d.count]),
  ];

  const csvContent = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gktest-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
