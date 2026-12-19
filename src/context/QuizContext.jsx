'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DIFFICULTY_POINTS,
  INITIAL_QUESTIONS,
  getLevelInfo,
} from '@/data/questions';
import { sendResendEmail } from '@/lib/resendEmail';
import { winCelebrationTemplate } from '@/lib/emailTemplates';
import { trackQuizAttempt, trackQuizComplete } from '@/lib/analyticsStore';
import { computeStudentStats } from '@/lib/practiceCycle';
import { ADMIN_SESSION_KEY, getCurrentUserRole, isPrivilegedRole, ROLE_CHANGED_EVENT } from '@/config/navigation';
import { DEFAULT_UNIFIED_SUBJECTS, INITIAL_PREMIUM_QUESTIONS, normalizeSubjectName } from '@/data/premiumResources';
import { STATE_AND_EXAM_QUESTIONS } from '@/data/stateAndExamQuestions';
import {
  deletePortalSubject,
  fetchAccessContext,
  fetchPortalSubjects,
  getLocalPortalSubjects,
  getStudentToken,
  isQuestionAccessibleToFree,
  normalizeAccessTier,
  savePortalSubject,
  SUBJECTS_CHANGED_EVENT,
  SUBSCRIPTION_CHANGED_EVENT,
} from '@/lib/portalStore';

const STORAGE_KEY = 'gk_india_academy_progress_v1';
const IMPORT_HISTORY_KEY = 'gk_india_academy_import_history_v1';

const defaultProgress = {
  points: 0,
  solvedIds: [],
  correctIds: [],
  attemptHistory: [],
  streak: 0,
  bestStreak: 0,
  bookmarkedIds: [],
  sprintBest: 0,
  customQuestions: [],
  deletedQuestionIds: [],
};

const QuizContext = createContext(null);

const LEGACY_CATEGORY_MAP = {
  Literature: 'Languages & Literature',
  Mathematics: 'Mathematics & Reasoning',
  Science: 'Science & Technology',
  'AI & Technology': 'Science & Technology',
  History: 'History & Heritage',
  Geography: 'Geography & Environment',
  India: 'Indian Studies & Politics',
  'Politics & Law': 'Indian Studies & Politics',
  Engineering: 'Engineering & Applied Science',
  'Odisha Special GK': 'State Special GK',
};

function inferMainCategory(subject = '') {
  const s = subject.toLowerCase();
  if (s.includes('current affairs') || s === 'national' || s.includes('scheme') || s.includes('appointment')) return 'Current Affairs';
  if (s.includes('international relations') || s === 'un' || s.includes('organisations') || s.includes('diplomacy') || s.includes('global affairs')) return 'International Studies';
  if (s === 'international') return 'Current Affairs';
  if (s.includes('literature') || s.includes('grammar') || s === 'hindi' || s === 'odia' || s === 'sanskrit' || s.includes('english')) return 'Languages & Literature';
  if (s.includes('math') || s.includes('aptitude') || s.includes('algebra') || s.includes('geometry') || s.includes('arithmetic') || s.includes('reasoning') || s.includes('statistic')) return 'Mathematics & Reasoning';
  if (s.includes('economy') || s.includes('economics') || s.includes('banking') || s.includes('budget') || s.includes('tax') || s.includes('finance') || s.includes('financial')) return 'Economics & Finance';
  if (s.includes('polity') || s.includes('constitution') || s.includes('governance') || s.includes('law') || s.includes('society')) return 'Indian Studies & Politics';
  if (s.includes('history') || s.includes('ancient') || s.includes('medieval') || s.includes('archaeology') || s.includes('culture')) return 'History & Heritage';
  if (s.includes('geography') || s.includes('ecology') || s.includes('climate') || s.includes('biodiversity') || s.includes('environment')) return 'Geography & Environment';
  if (s.includes('civil') || s.includes('mechanical') || s.includes('electrical') || s.includes('electronics') || s.includes('architecture') || s.includes('engineering')) return 'Engineering & Applied Science';
  if (s.includes('sport') || s.includes('game') || s.includes('trophy') || s.includes('trophies') || s.includes('championship') || s.includes('award') || s.includes('honour')) return 'Sports & Awards';
  if (s.includes('science') || s.includes('physics') || s.includes('chemistry') || s.includes('biology') || s.includes('computer') || s.includes('space') || s.includes('invention') || s === 'ai') return 'Science & Technology';
  return 'General Knowledge';
}

const ADMIN_AUTH_HEADER = 'gktest-admin-urmilasamal100@gmail.com';

export function QuizProvider({ children }) {
  const [state, setState] = useState(defaultProgress);
  const [hydrated, setHydrated] = useState(false);
  const [levelUpModal, setLevelUpModal] = useState(null);
  const [importHistory, setImportHistory] = useState([]);
  const [portalSubjects, setPortalSubjects] = useState(DEFAULT_UNIFIED_SUBJECTS);
  const [accessContext, setAccessContext] = useState({
    authenticated: false,
    isAdmin: false,
    isPremium: false,
    tier: 'free',
    student: null,
    subscription: { tier: 'free', status: 'free', expiresAt: null },
  });

  async function syncQuestionsAndAccess() {
    const role = getCurrentUserRole();
    const isAdmin = isPrivilegedRole(role);
    const adminHeader = isAdmin ? ADMIN_AUTH_HEADER : '';
    const ctx = await fetchAccessContext(adminHeader);
    setAccessContext({ ...ctx, isAdmin: ctx.isAdmin || isAdmin, isPremium: ctx.isPremium || isAdmin });

    fetchPortalSubjects(isAdmin, adminHeader)
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPortalSubjects(list);
      })
      .catch(() => {});

    const headers = {};
    const stuToken = getStudentToken();
    if (stuToken) headers['X-Student-Token'] = stuToken;
    if (isAdmin) headers['X-Admin-Auth'] = ADMIN_AUTH_HEADER;

    const query = isAdmin ? '/api/questions?includePending=1' : '/api/questions';
    fetch(query, { headers, cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.d1Connected) return;
        setState((prev) => {
          const existingMap = new Map(prev.customQuestions.map((q) => [q.id, q]));
          for (const dq of data.questions || []) {
            existingMap.set(dq.id, dq);
          }
          const hiddenSet = new Set([...(prev.deletedQuestionIds || []), ...(data.hiddenIds || [])]);
          return {
            ...prev,
            customQuestions: Array.from(existingMap.values()),
            deletedQuestionIds: Array.from(hiddenSet),
          };
        });
      })
      .catch(() => {});

    if (isAdmin) {
      fetch('/api/import-batches', { headers: { 'X-Admin-Auth': ADMIN_AUTH_HEADER }, cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && Array.isArray(data.batches) && data.batches.length > 0) {
            setImportHistory((prev) => {
              const map = new Map(prev.map((b) => [b.id, b]));
              for (const dbBatch of data.batches) map.set(dbBatch.id, dbBatch);
              const merged = Array.from(map.values()).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              try { localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(merged.slice(0, 100))); } catch (_) {}
              return merged;
            });
          }
        })
        .catch(() => {});
    }
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({ ...defaultProgress, ...parsed });
      }
      const rawHistory = localStorage.getItem(IMPORT_HISTORY_KEY);
      if (rawHistory) {
        const parsedHist = JSON.parse(rawHistory);
        if (Array.isArray(parsedHist)) setImportHistory(parsedHist);
      }
    } catch (_) {}
    setPortalSubjects(getLocalPortalSubjects(isPrivilegedRole(getCurrentUserRole())));
    setHydrated(true);
    syncQuestionsAndAccess();

    const onRefresh = () => syncQuestionsAndAccess();
    window.addEventListener(SUBSCRIPTION_CHANGED_EVENT, onRefresh);
    window.addEventListener(ROLE_CHANGED_EVENT, onRefresh);
    window.addEventListener(SUBJECTS_CHANGED_EVENT, onRefresh);
    return () => {
      window.removeEventListener(SUBSCRIPTION_CHANGED_EVENT, onRefresh);
      window.removeEventListener(ROLE_CHANGED_EVENT, onRefresh);
      window.removeEventListener(SUBJECTS_CHANGED_EVENT, onRefresh);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }, [state, hydrated]);

  const canSeePending = Boolean(accessContext.isAdmin);

  const publishedSubjects = useMemo(
    () => portalSubjects.filter((s) => s.status !== 'draft'),
    [portalSubjects]
  );

  const mergedQuestions = useMemo(() => {
    const hiddenIds = new Set(state.deletedQuestionIds || []);
    const draftSubjectNames = new Set(
      portalSubjects
        .filter((s) => s.status === 'draft')
        .map((s) => normalizeSubjectName(s.name))
    );

    const normalizedCustom = (state.customQuestions || []).map((q) => {
      const mappedLegacy = q.mainCategory ? (LEGACY_CATEGORY_MAP[q.mainCategory] || q.mainCategory) : null;
      const normCat = normalizeSubjectName(mappedLegacy || inferMainCategory(q.subject));
      return {
        ...q,
        mainCategory: normCat,
        subCategory: q.subCategory || q.subject,
        ageGroup: q.ageGroup || 'All Ages',
        educationLevel: q.educationLevel || 'Competitive Exams',
        accessTier: 'both',
        approvalStatus: q.approvalStatus || 'approved',
      };
    });

    const starterFree = INITIAL_QUESTIONS.map((q) => {
      const normCat = normalizeSubjectName((q.mainCategory && (LEGACY_CATEGORY_MAP[q.mainCategory] || q.mainCategory)) || inferMainCategory(q.subject));
      return {
        ...q,
        mainCategory: normCat,
        subCategory: q.subCategory || q.subject,
        ageGroup: q.ageGroup || 'All Ages',
        educationLevel: q.educationLevel || 'Competitive Exams',
        accessTier: 'both',
        approvalStatus: 'approved',
      };
    });

    const starterExtra = [...INITIAL_PREMIUM_QUESTIONS, ...STATE_AND_EXAM_QUESTIONS].map((q) => ({
      ...q,
      accessTier: 'both',
      approvalStatus: 'approved',
    }));

    return [...normalizedCustom, ...starterFree, ...starterExtra]
      .filter((q) => !hiddenIds.has(q.id))
      .filter((q) => accessContext.isAdmin || !draftSubjectNames.has(normalizeSubjectName(q.mainCategory)));
  }, [state.customQuestions, state.deletedQuestionIds, portalSubjects, accessContext.isAdmin]);

  // Memoize question lists so answering/bookmarking never creates new array refs that reset Practice state
  const allQuestions = useMemo(
    () => mergedQuestions.filter((q) => q.approvalStatus === 'approved'),
    [mergedQuestions]
  );
  const allAdminQuestions = useMemo(
    () => (canSeePending ? mergedQuestions : allQuestions),
    [canSeePending, mergedQuestions, allQuestions]
  );
  const draftQuestions = useMemo(
    () => (canSeePending ? mergedQuestions.filter((q) => q.approvalStatus === 'draft') : []),
    [canSeePending, mergedQuestions]
  );
  const freeQuestions = allQuestions;
  const premiumQuestions = allQuestions;
  const pendingReviewQuestions = useMemo(
    () => (canSeePending ? mergedQuestions.filter((q) => q.approvalStatus === 'pending') : []),
    [canSeePending, mergedQuestions]
  );
  const levelInfo = getLevelInfo(state.points);
  const studentStats = computeStudentStats(state.attemptHistory, state.solvedIds, state.correctIds);

  function answerQuestion(question, selectedIndex, meta = {}) {
    const isCorrect = selectedIndex === question.correctIndex;
    const base = DIFFICULTY_POINTS[question.difficulty] || 10;
    const cycleNumber = Number(meta?.cycle || 1);
    let earnedPoints = 0;

    const attemptRecord = {
      id: `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      cycle: cycleNumber,
      questionId: question.id,
      mainCategory: question.mainCategory || question.subject || 'General Knowledge',
      subCategory: question.subCategory || question.subject || 'Static GK',
      selectedOption: selectedIndex,
      isCorrect,
      timestamp: new Date().toISOString(),
    };

    setState((prev) => {
      const prevLevel = getLevelInfo(prev.points).current.level;
      const alreadySolvedCorrect = prev.correctIds.includes(question.id);
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      const nextBestStreak = Math.max(prev.bestStreak, nextStreak);

      if (isCorrect && !alreadySolvedCorrect) {
        const streakBonus = nextStreak >= 3 ? 5 : 0;
        earnedPoints = base + streakBonus;
      }

      const nextPoints = prev.points + earnedPoints;
      const nextLevelInfo = getLevelInfo(nextPoints);
      if (nextLevelInfo.current.level > prevLevel) {
        setLevelUpModal(nextLevelInfo.current);
        try {
          const rawStudent = localStorage.getItem('gk_india_academy_student_v1');
          if (rawStudent) {
            const stu = JSON.parse(rawStudent);
            if (stu?.email) {
              const tpl = winCelebrationTemplate({
                name: stu.name || 'Aspirant',
                level: nextLevelInfo.current.level,
                levelTitle: nextLevelInfo.current.title,
                points: nextPoints,
                badge: nextLevelInfo.current.badge,
              });
              sendResendEmail({ to: stu.email, subject: tpl.subject, html: tpl.html }).catch(() => {});
            }
          }
        } catch (_) {}
      }

      const existingHistory = Array.isArray(prev.attemptHistory) ? prev.attemptHistory : [];
      const nextHistory = [...existingHistory, attemptRecord].slice(-5000);

      return {
        ...prev,
        points: nextPoints,
        attemptHistory: nextHistory,
        solvedIds: prev.solvedIds.includes(question.id)
          ? prev.solvedIds
          : [...prev.solvedIds, question.id],
        correctIds:
          isCorrect && !alreadySolvedCorrect
            ? [...prev.correctIds, question.id]
            : prev.correctIds,
        streak: nextStreak,
        bestStreak: nextBestStreak,
      };
    });

    trackQuizAttempt({
      question,
      isCorrect,
      scoreDelta: isCorrect ? base : 0,
      cycle: cycleNumber,
    });

    return { isCorrect, earnedPoints, attemptRecord };
  }

  function completeSprint(correctCount, answeredCount = 8) {
    const bonus = correctCount * 10 + (correctCount >= 3 ? 20 : 0);
    setState((prev) => {
      const prevLevel = getLevelInfo(prev.points).current.level;
      const nextPoints = prev.points + bonus;
      const nextLevelInfo = getLevelInfo(nextPoints);
      if (nextLevelInfo.current.level > prevLevel) {
        setLevelUpModal(nextLevelInfo.current);
        try {
          const rawStudent = localStorage.getItem('gk_india_academy_student_v1');
          if (rawStudent) {
            const stu = JSON.parse(rawStudent);
            if (stu?.email) {
              const tpl = winCelebrationTemplate({
                name: stu.name || 'Aspirant',
                level: nextLevelInfo.current.level,
                levelTitle: nextLevelInfo.current.title,
                points: nextPoints,
                badge: nextLevelInfo.current.badge,
              });
              sendResendEmail({ to: stu.email, subject: tpl.subject, html: tpl.html }).catch(() => {});
            }
          }
        } catch (_) {}
      }
      return {
        ...prev,
        points: nextPoints,
        sprintBest: Math.max(prev.sprintBest, correctCount),
      };
    });
    trackQuizComplete({
      mode: 'sprint',
      answeredCount,
      correctCount,
      scoreDelta: bonus,
    });
    return bonus;
  }

  function toggleBookmark(questionId) {
    setState((prev) => {
      const exists = prev.bookmarkedIds.includes(questionId);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((id) => id !== questionId)
          : [questionId, ...prev.bookmarkedIds],
      };
    });
  }

  function addCustomQuestion(q) {
    if (!isPrivilegedRole(getCurrentUserRole())) return null;
    const newQ = {
      ...q,
      entryMethod: q.entryMethod || (q.source === 'bulk' ? 'bulk' : q.source === 'ai' ? 'ai' : 'single'),
      accessTier: normalizeAccessTier(q.accessTier),
      approvalStatus: q.approvalStatus || 'approved',
      source: q.source || 'admin',
      createdAt: new Date().toISOString(),
      id: (q.source === 'community' ? 'user-' : 'custom-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    };
    setState((prev) => ({
      ...prev,
      customQuestions: [newQ, ...prev.customQuestions],
    }));
    fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
      body: JSON.stringify(newQ),
    }).catch(() => {});
    return newQ;
  }

  function addCustomQuestionsBatch(questions) {
    if (!isPrivilegedRole(getCurrentUserRole()) && !accessContext.isPremium) return [];
    const isAdmin = isPrivilegedRole(getCurrentUserRole());
    const now = Date.now();
    const stamped = questions.map((q, idx) => {
      const { tempId, ...rest } = q;
      return {
        ...rest,
        accessTier: normalizeAccessTier(rest.accessTier),
        approvalStatus: rest.approvalStatus || (isAdmin ? 'approved' : 'pending'),
        source: rest.source || 'ai',
        createdAt: new Date().toISOString(),
        id: rest.id || `ai-${now.toString(36)}-${idx}`,
      };
    });
    setState((prev) => ({
      ...prev,
      customQuestions: [...stamped, ...prev.customQuestions],
    }));
    if (isAdmin) {
      fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify({ questions: stamped }),
      }).catch(() => {});
    }
    return stamped;
  }

  function upsertImportBatch(batchRecord) {
    setImportHistory((prev) => {
      const next = [batchRecord, ...prev.filter((b) => b.id !== batchRecord.id)].slice(0, 100);
      try {
        localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    fetch('/api/import-batches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
      body: JSON.stringify(batchRecord),
    }).catch(() => {});
  }

  async function publishQuestionsInBatches({
    questions = [],
    batchMeta = {},
    mode = 'publish', // 'publish' | 'draft'
    existingBatchId = null,
    chunkSize = 25,
    onProgress,
  }) {
    if (!isPrivilegedRole(getCurrentUserRole())) {
      throw new Error('Unauthorized: Admin login required for bulk import.');
    }
    const batchId = existingBatchId || `batch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date().toISOString();
    const targetApproval = mode === 'draft' ? 'draft' : 'approved';

    const prepared = questions.map((q, idx) => ({
      id: q.id || `bulk-${batchId}-${idx}`,
      batchId,
      entryMethod: 'bulk',
      source: 'bulk',
      submittedBy: 'Admin (Bulk)',
      mainCategory: q.mainCategory || batchMeta.mainCategory || 'General Knowledge',
      subCategory: q.subCategory || batchMeta.subCategory || q.mainCategory || 'Static GK',
      subject: q.subject || q.subCategory || batchMeta.subCategory || batchMeta.mainCategory || 'Static GK',
      topics: Array.isArray(q.topics) ? q.topics : Array.isArray(batchMeta.topics) ? batchMeta.topics : [],
      stateTag: q.stateTag !== undefined ? q.stateTag : batchMeta.stateTag || '',
      exam: q.exam !== undefined ? q.exam : batchMeta.exam || 'General Practice',
      difficulty: q.difficulty || 'Medium',
      ageGroup: 'All Ages',
      educationLevel: 'Competitive Exams',
      accessTier: 'both',
      approvalStatus: q.forceDraft ? 'draft' : targetApproval,
      question: String(q.question || '').trim(),
      options: [0, 1, 2, 3].map((i) => String(q.options?.[i] || '').trim()),
      correctIndex: q.correctIndex === null || q.correctIndex === undefined ? 0 : Number(q.correctIndex),
      explanation: String(q.explanation || '').trim(),
      createdAt: q.createdAt || nowIso,
      updatedAt: nowIso,
    }));

    const savedQuestions = [];
    const failedQuestions = [];
    const totalChunks = Math.max(1, Math.ceil(prepared.length / chunkSize));

    for (let c = 0; c < prepared.length; c += chunkSize) {
      const chunk = prepared.slice(c, c + chunkSize);
      const chunkIndex = Math.floor(c / chunkSize) + 1;
      if (onProgress) {
        onProgress({ chunkIndex, totalChunks, processed: c, total: prepared.length });
      }
      try {
        const res = await fetch('/api/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
          body: JSON.stringify({ questions: chunk }),
        });
        if (res.status === 401 || res.status === 403) {
          throw new Error('Unauthorized admin session.');
        }
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          for (const item of chunk) {
            failedQuestions.push({ ...item, reason: data?.error || `HTTP ${res.status}` });
          }
        } else if (data && Array.isArray(data.failedItems) && data.failedItems.length > 0) {
          const failedIdSet = new Set(data.failedItems.map((f) => f.id));
          for (const item of chunk) {
            if (failedIdSet.has(item.id)) {
              const reason = data.failedItems.find((f) => f.id === item.id)?.reason || 'Server validation failed';
              failedQuestions.push({ ...item, reason });
            } else {
              savedQuestions.push(item);
            }
          }
        } else {
          // Covers D1 success or offline client-only mode seamlessly
          for (const item of chunk) savedQuestions.push(item);
        }
      } catch (err) {
        // Network error — keep any previous chunks intact, queue chunk items as failed for Retry
        for (const item of chunk) {
          failedQuestions.push({ ...item, reason: err.message || 'Network/batch error' });
        }
      }
      // Yield to browser event loop between chunks so large 500+ imports stay smooth
      await new Promise((r) => setTimeout(r, 15));
    }

    if (onProgress) {
      onProgress({ chunkIndex: totalChunks, totalChunks, processed: prepared.length, total: prepared.length });
    }

    if (savedQuestions.length > 0) {
      setState((prev) => {
        const map = new Map(prev.customQuestions.map((q) => [q.id, q]));
        for (const sq of savedQuestions) map.set(sq.id, sq);
        return { ...prev, customQuestions: Array.from(map.values()) };
      });
    }

    const publishedCount = savedQuestions.filter((q) => q.approvalStatus === 'approved').length;
    const draftCount = savedQuestions.filter((q) => q.approvalStatus === 'draft').length;
    const failedCount = failedQuestions.length;

    const batchRecord = {
      id: batchId,
      title: batchMeta.title || `Bulk Import (${new Date().toLocaleDateString()})`,
      categoryMode: batchMeta.categoryMode || 'subject',
      selectedCategories: batchMeta.selectedCategories || {},
      totalQuestions: batchMeta.totalDetected || prepared.length,
      publishedCount,
      draftCount,
      failedCount,
      needsReviewCount: Number(batchMeta.needsReviewCount || 0),
      status:
        failedCount > 0 && savedQuestions.length > 0
          ? 'partial'
          : failedCount > 0 && savedQuestions.length === 0
          ? 'failed'
          : mode === 'draft'
          ? 'draft'
          : 'completed',
      failedItems: failedQuestions,
      createdAt: batchMeta.createdAt || nowIso,
      updatedAt: new Date().toISOString(),
    };
    upsertImportBatch(batchRecord);

    return { batchRecord, savedQuestions, failedQuestions };
  }

  function approveQuestionDraft(id, accessTier = 'both') {
    updateCustomQuestion(id, { approvalStatus: 'approved', accessTier });
  }

  function rejectQuestionDraft(id) {
    deleteCustomQuestion(id);
  }

  function updateCustomQuestion(id, updates) {
    if (!isPrivilegedRole(getCurrentUserRole())) return;
    let savedCopy = null;
    let hideOriginalId = null;
    setState((prev) => {
      const existsInCustom = prev.customQuestions.some((q) => q.id === id);
      if (existsInCustom) {
        const nextCustom = prev.customQuestions.map((q) => {
          if (q.id !== id) return q;
          savedCopy = { ...q, ...updates, updatedAt: new Date().toISOString() };
          return savedCopy;
        });
        return { ...prev, customQuestions: nextCustom };
      }
      // Editing a built-in starter question: clone into customQuestions & hide original ID
      const orig =
        INITIAL_QUESTIONS.find((q) => q.id === id) ||
        INITIAL_PREMIUM_QUESTIONS.find((q) => q.id === id) ||
        STATE_AND_EXAM_QUESTIONS.find((q) => q.id === id);
      if (!orig) return prev;
      hideOriginalId = id;
      savedCopy = {
        ...orig,
        ...updates,
        id: `edited-${id}-${Date.now().toString(36)}`,
        source: 'admin',
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        customQuestions: [savedCopy, ...prev.customQuestions],
        deletedQuestionIds: prev.deletedQuestionIds?.includes(id)
          ? prev.deletedQuestionIds
          : [...(prev.deletedQuestionIds || []), id],
      };
    });
    if (savedCopy) {
      fetch('/api/questions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify({ ...savedCopy, hideOriginalId }),
      }).catch(() => {});
    }
  }

  function deleteCustomQuestion(id) {
    if (!isPrivilegedRole(getCurrentUserRole())) return;
    setState((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.filter((q) => q.id !== id),
      deletedQuestionIds:
        INITIAL_QUESTIONS.some((q) => q.id === id) ||
        INITIAL_PREMIUM_QUESTIONS.some((q) => q.id === id) ||
        STATE_AND_EXAM_QUESTIONS.some((q) => q.id === id)
          ? [...(prev.deletedQuestionIds || []), id]
          : prev.deletedQuestionIds || [],
    }));
    fetch(`/api/questions?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Auth': ADMIN_AUTH_HEADER },
    }).catch(() => {});
  }

  function deleteQuestionsBlock(ids = []) {
    if (!isPrivilegedRole(getCurrentUserRole())) return 0;
    const cleanIds = [...new Set((ids || []).map((x) => String(x || '').trim()).filter(Boolean))];
    if (cleanIds.length === 0) return 0;
    const idSet = new Set(cleanIds);
    const starterSet = new Set(
      [...INITIAL_QUESTIONS, ...INITIAL_PREMIUM_QUESTIONS, ...STATE_AND_EXAM_QUESTIONS].map((q) => q.id)
    );
    setState((prev) => {
      const nextHidden = new Set(prev.deletedQuestionIds || []);
      for (const id of cleanIds) {
        if (starterSet.has(id)) nextHidden.add(id);
      }
      return {
        ...prev,
        customQuestions: prev.customQuestions.filter((q) => !idSet.has(q.id)),
        deletedQuestionIds: Array.from(nextHidden),
      };
    });
    fetch('/api/questions', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
      body: JSON.stringify({ ids: cleanIds }),
    }).catch(() => {});
    return cleanIds.length;
  }

  function deleteImportBatchAndQuestions(batchId) {
    if (!isPrivilegedRole(getCurrentUserRole()) || !batchId) return 0;
    let removedCount = 0;
    setState((prev) => {
      const remaining = prev.customQuestions.filter((q) => {
        if (q.batchId === batchId || String(q.id || '').startsWith(`bulk-${batchId}-`)) {
          removedCount++;
          return false;
        }
        return true;
      });
      return { ...prev, customQuestions: remaining };
    });
    setImportHistory((prev) => {
      const next = prev.filter((b) => b.id !== batchId);
      try {
        localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    fetch(`/api/questions?batchId=${encodeURIComponent(batchId)}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Auth': ADMIN_AUTH_HEADER },
    }).catch(() => {});
    return removedCount;
  }

  async function saveSubjectConfig(subjectObj, options = {}) {
    if (!isPrivilegedRole(getCurrentUserRole())) return null;
    const saved = await savePortalSubject(subjectObj, options, ADMIN_AUTH_HEADER);
    setPortalSubjects(getLocalPortalSubjects(true));

    if (options.previousName && options.previousName !== saved.name) {
      setState((prev) => ({
        ...prev,
        customQuestions: prev.customQuestions.map((q) =>
          q.mainCategory === options.previousName ? { ...q, mainCategory: saved.name } : q
        ),
      }));
    }
    if (options.syncItemsTier) {
      const nextTier = saved.accessLevel === 'premium' ? 'premium' : 'free';
      setState((prev) => ({
        ...prev,
        customQuestions: prev.customQuestions.map((q) =>
          normalizeSubjectName(q.mainCategory) === saved.name ? { ...q, accessTier: nextTier } : q
        ),
      }));
    }
    return saved;
  }

  async function deleteSubjectConfig(id) {
    if (!isPrivilegedRole(getCurrentUserRole())) return;
    await deletePortalSubject(id, ADMIN_AUTH_HEADER);
    setPortalSubjects(getLocalPortalSubjects(true));
  }

  function resetProgress() {
    setState((prev) => ({
      ...defaultProgress,
      customQuestions: prev.customQuestions,
    }));
  }

  return (
    <QuizContext.Provider
      value={{
        ...state,
        allQuestions,
        allAdminQuestions,
        draftQuestions,
        importHistory,
        studentStats,
        freeQuestions,
        premiumQuestions,
        pendingReviewQuestions,
        portalSubjects,
        publishedSubjects,
        accessContext,
        refreshAccessContext: syncQuestionsAndAccess,
        saveSubjectConfig,
        deleteSubjectConfig,
        levelInfo,
        hydrated,
        levelUpModal,
        dismissLevelUp: () => setLevelUpModal(null),
        answerQuestion,
        completeSprint,
        toggleBookmark,
        addCustomQuestion,
        addCustomQuestionsBatch,
        publishQuestionsInBatches,
        approveQuestionDraft,
        rejectQuestionDraft,
        updateCustomQuestion,
        deleteCustomQuestion,
        deleteQuestionsBlock,
        deleteImportBatchAndQuestions,
        resetProgress,
      }}
    >
      {children}
    </QuizContext.Provider>
  );
}

export function useQuiz() {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error('useQuiz must be used within QuizProvider');
  return ctx;
}
