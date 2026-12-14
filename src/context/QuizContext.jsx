'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DIFFICULTY_POINTS,
  INITIAL_QUESTIONS,
  getLevelInfo,
} from '@/data/questions';
import { sendResendEmail } from '@/lib/resendEmail';
import { winCelebrationTemplate } from '@/lib/emailTemplates';
import { trackQuizAttempt, trackQuizComplete } from '@/lib/analyticsStore';

const STORAGE_KEY = 'gk_india_academy_progress_v1';

const defaultProgress = {
  points: 0,
  solvedIds: [],
  correctIds: [],
  streak: 0,
  bestStreak: 0,
  bookmarkedIds: [],
  sprintBest: 0,
  customQuestions: [],
};

const QuizContext = createContext(null);

function inferMainCategory(subject = '') {
  const s = subject.toLowerCase();
  if (s.includes('math') || s.includes('aptitude') || s.includes('algebra') || s.includes('geometry')) return 'Mathematics';
  if (s.includes('polity') || s.includes('constitution') || s.includes('law')) return 'Politics & Law';
  if (s.includes('history')) return 'History';
  if (s.includes('geography')) return 'Geography';
  if (s.includes('science') || s.includes('physics') || s.includes('chemistry') || s.includes('biology')) return 'Science';
  if (s.includes('economy') || s.includes('current affairs')) return 'India';
  if (s.includes('computer') || s.includes('engineering')) return 'Engineering';
  if (s.includes('ai') || s.includes('artificial intelligence')) return 'AI & Technology';
  return 'General Knowledge';
}

export function QuizProvider({ children }) {
  const [state, setState] = useState(defaultProgress);
  const [hydrated, setHydrated] = useState(false);
  const [levelUpModal, setLevelUpModal] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({ ...defaultProgress, ...parsed });
      }
    } catch (_) {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }, [state, hydrated]);

  const allQuestions = [...state.customQuestions, ...INITIAL_QUESTIONS].map((q) => ({
    ...q,
    mainCategory: q.mainCategory || inferMainCategory(q.subject),
    subCategory: q.subCategory || q.subject,
    ageGroup: q.ageGroup || 'All Ages',
    educationLevel: q.educationLevel || 'Competitive Exams',
  }));
  const levelInfo = getLevelInfo(state.points);

  function answerQuestion(question, selectedIndex) {
    const isCorrect = selectedIndex === question.correctIndex;
    const base = DIFFICULTY_POINTS[question.difficulty] || 10;
    let earnedPoints = 0;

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

      return {
        ...prev,
        points: nextPoints,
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
    });

    return { isCorrect, earnedPoints };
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
    const newQ = {
      ...q,
      source: q.source || 'admin',
      createdAt: new Date().toISOString(),
      id: (q.source === 'community' ? 'user-' : 'custom-') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    };
    setState((prev) => ({
      ...prev,
      customQuestions: [newQ, ...prev.customQuestions],
    }));
    return newQ;
  }

  function addCustomQuestionsBatch(questions) {
    const now = Date.now();
    const stamped = questions.map((q, idx) => {
      const { tempId, ...rest } = q;
      return {
        ...rest,
        source: rest.source || 'ai',
        createdAt: new Date().toISOString(),
        id: `ai-${now.toString(36)}-${idx}`,
      };
    });
    setState((prev) => ({
      ...prev,
      customQuestions: [...stamped, ...prev.customQuestions],
    }));
    return stamped;
  }

  function deleteCustomQuestion(id) {
    setState((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.filter((q) => q.id !== id),
    }));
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
        levelInfo,
        hydrated,
        levelUpModal,
        dismissLevelUp: () => setLevelUpModal(null),
        answerQuestion,
        completeSprint,
        toggleBookmark,
        addCustomQuestion,
        addCustomQuestionsBatch,
        deleteCustomQuestion,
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
