'use client';

import {
  DEFAULT_UNIFIED_SUBJECTS,
  INITIAL_MOCK_TESTS,
  INITIAL_STUDY_MATERIALS,
  normalizeSubjectName,
} from '@/data/premiumResources';

export const STUDENT_TOKEN_KEY = 'gktest_student_token_v1';
export const STUDENT_PROFILE_KEY = 'gk_india_academy_student_v1';
export const FREE_USAGE_LOCAL_KEY = 'gktest_free_daily_usage_v1';
export const PORTAL_SETTINGS_LOCAL_KEY = 'gktest_portal_settings_v1';
export const PORTAL_SUBJECTS_LOCAL_KEY = 'gktest_portal_subjects_v1';
export const SUBSCRIPTION_CHANGED_EVENT = 'gktest:subscription-changed';
export const SUBJECTS_CHANGED_EVENT = 'gktest:subjects-changed';

export const DEFAULT_CLIENT_PLANS = [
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

export function getStudentToken() {
  if (typeof window === 'undefined') return '';
  try {
    return localStorage.getItem(STUDENT_TOKEN_KEY) || '';
  } catch (_) {
    return '';
  }
}

export function setStudentSession(token, student, subscription) {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem(STUDENT_TOKEN_KEY, token);
    if (student) {
      localStorage.setItem(
        STUDENT_PROFILE_KEY,
        JSON.stringify({
          name: student.name || student.fullName || '',
          email: student.email || '',
          targetExam: student.targetExam || 'UPSC / State PSC',
          subscription: subscription || { tier: 'free', status: 'active' },
        })
      );
    }
    window.dispatchEvent(new Event(SUBSCRIPTION_CHANGED_EVENT));
  } catch (_) {}
}

export function clearStudentSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STUDENT_TOKEN_KEY);
    localStorage.removeItem(STUDENT_PROFILE_KEY);
    window.dispatchEvent(new Event(SUBSCRIPTION_CHANGED_EVENT));
  } catch (_) {}
}

export async function fetchAccessContext(adminToken = '') {
  const token = getStudentToken();
  const headers = {};
  if (token) headers['X-Student-Token'] = token;
  if (adminToken) headers['X-Admin-Auth'] = adminToken;

  try {
    const res = await fetch('/api/student/me', { headers, cache: 'no-store' });
    if (res.ok) {
      return await res.json();
    }
  } catch (_) {}

  // Offline / static dev fallback
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      authenticated: Boolean(parsed?.email),
      isAdmin: Boolean(adminToken),
      isPremium: Boolean(adminToken),
      tier: adminToken ? 'admin' : 'free',
      student: parsed || null,
      subscription: { tier: 'free', status: 'free', expiresAt: null },
    };
  } catch (_) {
    return { authenticated: false, isAdmin: false, isPremium: false, tier: 'free', student: null, subscription: { tier: 'free' } };
  }
}

export async function registerStudentAccount({ fullName, email, password, targetExam }) {
  const res = await fetch('/api/student/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password, targetExam }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  setStudentSession(data.token, data.student, data.subscription);
  return data;
}

export async function loginStudentAccount({ email, password }) {
  const res = await fetch('/api/student/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Sign in failed');
  setStudentSession(data.token, data.student, data.subscription);
  return data;
}

export async function fetchSubscriptionPlans() {
  try {
    const res = await fetch('/api/subscriptions/plans', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.plans) && data.plans.length > 0) return data.plans;
    }
  } catch (_) {}
  return DEFAULT_CLIENT_PLANS;
}

export async function createSubscriptionOrder(planId, paymentMethod = 'upi') {
  const token = getStudentToken();
  const res = await fetch('/api/subscriptions/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Student-Token': token } : {}),
    },
    body: JSON.stringify({ planId, paymentMethod }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not initiate order');
  return data;
}

export async function verifySubscriptionOrder({ orderId, orderSignature, paymentReference }) {
  const token = getStudentToken();
  const res = await fetch('/api/subscriptions/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-Student-Token': token } : {}),
    },
    body: JSON.stringify({ orderId, orderSignature, paymentReference }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Payment verification failed');
  if (data.token) {
    try {
      const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
      const stu = raw ? JSON.parse(raw) : {};
      setStudentSession(data.token, stu, data.subscription);
    } catch (_) {}
  }
  return data;
}

export async function fetchPortalSettings() {
  try {
    const res = await fetch('/api/portal/settings', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.settings) {
        localStorage.setItem(PORTAL_SETTINGS_LOCAL_KEY, JSON.stringify(data.settings));
        return data.settings;
      }
    }
  } catch (_) {}
  try {
    const raw = localStorage.getItem(PORTAL_SETTINGS_LOCAL_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { freeDailyLimit: 15, freeMockTestsEnabled: true, premiumFeaturesEnabled: true, aiGenerationEnabled: true };
}

export function getLocalFreeDailyStatus(limit = 15) {
  if (typeof window === 'undefined') return { count: 0, limit, remaining: limit };
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem(FREE_USAGE_LOCAL_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.date === today) {
      return { count: parsed.count || 0, limit, remaining: Math.max(0, limit - (parsed.count || 0)) };
    }
  } catch (_) {}
  return { count: 0, limit, remaining: limit };
}

export async function consumeFreeUsageSlot(visitorId = 'anon', fallbackLimit = 15) {
  const token = getStudentToken();
  const today = new Date().toISOString().slice(0, 10);
  let limit = fallbackLimit;

  try {
    const res = await fetch('/api/free-usage/consume', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Student-Token': token } : {}),
      },
      body: JSON.stringify({ visitorId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      return { allowed: false, count: data.count || limit, limit: data.limit || limit, remaining: 0, error: data.error };
    }
    if (res.ok && data.d1Connected !== false) {
      return {
        allowed: data.allowed !== false,
        unlimited: Boolean(data.unlimited),
        count: data.count || 0,
        limit: data.limit || limit,
        remaining: data.remaining ?? limit,
      };
    }
    if (data.limit) limit = data.limit;
  } catch (_) {}

  // Client tracking sync if D1 isn't bound
  try {
    const cur = getLocalFreeDailyStatus(limit);
    if (cur.count >= limit) {
      return {
        allowed: false,
        count: cur.count,
        limit,
        remaining: 0,
        error: `Daily Free limit (${limit} MCQs/day) reached. Upgrade to Premium for unlimited practice.`,
      };
    }
    const nextCount = cur.count + 1;
    localStorage.setItem(FREE_USAGE_LOCAL_KEY, JSON.stringify({ date: today, count: nextCount }));
    return { allowed: true, count: nextCount, limit, remaining: Math.max(0, limit - nextCount) };
  } catch (_) {
    return { allowed: true, count: 0, limit, remaining: limit };
  }
}

export async function fetchPortalResources(tier = 'free', adminToken = '') {
  const token = getStudentToken();
  const headers = {};
  if (token) headers['X-Student-Token'] = token;
  if (adminToken) headers['X-Admin-Auth'] = adminToken;

  let serverMaterials = [];
  let serverMocks = [];
  let forbidden = false;

  try {
    const res = await fetch(`/api/portal/resources?tier=${encodeURIComponent(tier)}`, { headers, cache: 'no-store' });
    if (res.status === 403) {
      forbidden = true;
    } else if (res.ok) {
      const data = await res.json();
      serverMaterials = Array.isArray(data.materials) ? data.materials : [];
      serverMocks = Array.isArray(data.mockTests) ? data.mockTests : [];
    }
  } catch (_) {}

  if (forbidden || (tier === 'premium' && !token && !adminToken)) {
    return { forbidden: true, materials: [], mockTests: [] };
  }

  const filterFn = (item) => (tier === 'free' ? item.accessTier === 'free' : true);
  const materialsMap = new Map();
  for (const m of INITIAL_STUDY_MATERIALS.filter(filterFn)) materialsMap.set(m.id, m);
  for (const m of serverMaterials) {
    materialsMap.set(m.id, {
      id: m.id,
      title: m.title,
      subject: m.subject,
      topic: m.topic,
      accessTier: m.access_tier || m.accessTier || 'free',
      materialType: m.material_type || m.materialType || 'notes',
      content: m.content,
    });
  }

  const mocksMap = new Map();
  for (const t of INITIAL_MOCK_TESTS.filter(filterFn)) mocksMap.set(t.id, t);
  for (const t of serverMocks) {
    mocksMap.set(t.id, {
      id: t.id,
      title: t.title,
      subject: t.subject,
      accessTier: t.access_tier || t.accessTier || 'free',
      durationMinutes: Number(t.duration_minutes || t.durationMinutes || 30),
      isPyq: Boolean(t.is_pyq || t.isPyq),
      yearLabel: t.year_label || t.yearLabel || '',
      questionIds: t.questionIds || [],
    });
  }

  return {
    forbidden: false,
    materials: Array.from(materialsMap.values()),
    mockTests: Array.from(mocksMap.values()),
  };
}

export function getLocalPortalSubjects(includeDrafts = false) {
  const map = new Map();
  for (const s of DEFAULT_UNIFIED_SUBJECTS) {
    map.set(s.id, { ...s, topics: (s.topics || []).map((t) => ({ ...t })) });
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(PORTAL_SUBJECTS_LOCAL_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          for (const item of list) {
            if (!item || !item.id) continue;
            const normName = normalizeSubjectName(item.name);
            map.set(item.id, {
              ...item,
              name: normName,
              accessLevel: item.accessLevel === 'premium' ? 'premium' : 'free',
              status: item.status === 'draft' ? 'draft' : 'published',
              topics: Array.isArray(item.topics) ? item.topics : [],
            });
          }
        }
      }
    } catch (_) {}
  }
  return Array.from(map.values())
    .filter((s) => includeDrafts || s.status !== 'draft')
    .sort((a, b) => (a.sortOrder || 50) - (b.sortOrder || 50));
}

export async function fetchPortalSubjects(includeDrafts = false, adminToken = '') {
  const localMap = new Map(getLocalPortalSubjects(true).map((s) => [s.id, s]));
  try {
    const headers = adminToken ? { 'X-Admin-Auth': adminToken } : {};
    const q = includeDrafts ? '?includeDrafts=1' : '';
    const res = await fetch(`/api/portal/subjects${q}`, { headers, cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.d1Connected && Array.isArray(data.subjects) && data.subjects.length > 0) {
        for (const s of data.subjects) {
          localMap.set(s.id, {
            ...s,
            name: normalizeSubjectName(s.name),
          });
        }
        try {
          localStorage.setItem(PORTAL_SUBJECTS_LOCAL_KEY, JSON.stringify(Array.from(localMap.values())));
        } catch (_) {}
      }
    }
  } catch (_) {}
  return Array.from(localMap.values())
    .filter((s) => includeDrafts || s.status !== 'draft')
    .sort((a, b) => (a.sortOrder || 50) - (b.sortOrder || 50));
}

export async function savePortalSubject(subjectObj, options = {}, adminToken = '') {
  const cleanSubj = {
    id: subjectObj.id || `subj_${Date.now().toString(36)}`,
    name: normalizeSubjectName(String(subjectObj.name || '').trim()),
    description: String(subjectObj.description || '').trim(),
    categoryGroup: subjectObj.categoryGroup || 'Core GK & Academic',
    icon: subjectObj.icon || '📚',
    accessLevel: subjectObj.accessLevel === 'premium' ? 'premium' : 'free',
    status: subjectObj.status === 'draft' ? 'draft' : 'published',
    topics: Array.isArray(subjectObj.topics) ? subjectObj.topics : [],
    sortOrder: Number(subjectObj.sortOrder || 50),
    updatedAt: new Date().toISOString(),
  };

  const current = getLocalPortalSubjects(true);
  const nextMap = new Map(current.map((s) => [s.id, s]));
  nextMap.set(cleanSubj.id, cleanSubj);
  try {
    localStorage.setItem(PORTAL_SUBJECTS_LOCAL_KEY, JSON.stringify(Array.from(nextMap.values())));
    window.dispatchEvent(new Event(SUBJECTS_CHANGED_EVENT));
  } catch (_) {}

  try {
    await fetch('/api/portal/subjects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(adminToken ? { 'X-Admin-Auth': adminToken } : {}),
      },
      body: JSON.stringify({
        ...cleanSubj,
        previousName: options.previousName,
        syncItemsTier: Boolean(options.syncItemsTier),
      }),
    });
  } catch (_) {}

  return cleanSubj;
}

export async function deletePortalSubject(id, adminToken = '') {
  const current = getLocalPortalSubjects(true).filter((s) => s.id !== id);
  try {
    localStorage.setItem(PORTAL_SUBJECTS_LOCAL_KEY, JSON.stringify(current));
    window.dispatchEvent(new Event(SUBJECTS_CHANGED_EVENT));
  } catch (_) {}
  try {
    await fetch(`/api/portal/subjects?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: adminToken ? { 'X-Admin-Auth': adminToken } : {},
    });
  } catch (_) {}
}

export function isTopicOrSubjectLocked(subjectsList = [], subjectName = '', topicName = '') {
  const normSub = normalizeSubjectName(subjectName);
  const subj = subjectsList.find((s) => normalizeSubjectName(s.name) === normSub);
  if (subj) {
    if (subj.accessLevel === 'premium') return true;
    if (topicName && Array.isArray(subj.topics)) {
      const topicObj = subj.topics.find((t) => (typeof t === 'string' ? t : t.name) === topicName);
      if (topicObj && typeof topicObj === 'object' && topicObj.accessLevel === 'premium') {
        return true;
      }
    }
  }
  return false;
}

export function normalizeAccessTier(tier = 'free') {
  if (tier === 'both') return 'both';
  if (tier === 'premium') return 'premium';
  return 'free';
}

export function accessTierToArray(tier = 'free') {
  if (tier === 'both') return ['free', 'premium'];
  if (tier === 'premium') return ['premium'];
  return ['free'];
}

export function tiersArrayToAccessTier(arr = []) {
  const hasFree = arr.includes('free');
  const hasPrem = arr.includes('premium');
  if (hasFree && hasPrem) return 'both';
  if (hasPrem) return 'premium';
  return 'free';
}

export function isQuestionAccessibleToFree(q, subjectsList = []) {
  if (!q) return false;
  if (q.accessTier === 'both') return true;
  if (q.accessTier === 'premium') return false;
  return !isTopicOrSubjectLocked(subjectsList, q.mainCategory || q.subject, q.subCategory || q.subject);
}

