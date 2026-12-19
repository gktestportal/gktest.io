'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Flame,
  GraduationCap,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { LEVELS } from '@/data/questions';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_STATE_METADATA,
  INDIAN_UNION_TERRITORIES,
  STATE_REGIONS,
  filterQuestionsByTrack,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { trackQuizStart } from '@/lib/analyticsStore';
import {
  buildCycleQuestionList,
  computeCycleProgressPercent,
  formatAccuracyPercent,
} from '@/lib/practiceCycle';

function PracticeQuerySync({ previewMode, onApplyParams }) {
  const searchParams = useSearchParams();
  const track = searchParams ? searchParams.get('track') : null;
  const cat = searchParams ? searchParams.get('category') : null;
  const topic = searchParams ? searchParams.get('topic') : null;
  const state = searchParams ? searchParams.get('state') : null;
  const exam = searchParams ? searchParams.get('exam') : null;
  const qSearch = searchParams ? searchParams.get('search') : null;

  useEffect(() => {
    if (previewMode) return;
    if (track || cat || topic || state || exam || qSearch) {
      onApplyParams({ track, cat, topic, state, exam, qSearch });
    }
  }, [previewMode, track, cat, topic, state, exam, qSearch, onApplyParams]);

  return null;
}

export default function PublicHomeView({ previewMode = false }) {
  const {
    allQuestions,
    publishedSubjects,
    points,
    attemptHistory,
    studentStats,
    solvedIds,
    correctIds,
    streak,
    bestStreak,
    bookmarkedIds,
    levelInfo,
    answerQuestion,
    completeSprint,
    toggleBookmark,
  } = useQuiz();

  const [mode, setMode] = useState('practice'); // 'practice' | 'sprint' | 'saved'
  const [trackMode, setTrackMode] = useState('subject'); // 'subject' | 'state' | 'exam'
  const [mainCategory, setMainCategory] = useState('All Subjects');
  const [subCategory, setSubCategory] = useState('All Sub-Subjects');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [examFilter, setExamFilter] = useState('All Indian Exams');
  const [search, setSearch] = useState('');
  const [stateRegion, setStateRegion] = useState('All (36)');
  const [stateDirectoryQuery, setStateDirectoryQuery] = useState('');
  const [showExplorerGrid, setShowExplorerGrid] = useState(true);
  const [cycleNumber, setCycleNumber] = useState(1);
  const [cycleQuestions, setCycleQuestions] = useState([]);
  const [cycleCompleted, setCycleCompleted] = useState(false);
  const [cycleResults, setCycleResults] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const autoNextTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    };
  }, []);

  const handleApplyQueryParams = React.useCallback(({ track, cat, topic, state, exam, qSearch }) => {
    if (track === 'state' || state) {
      setTrackMode('state');
      if (state) setStateFilter(state);
      setMode('practice');
    } else if (track === 'exam' || exam) {
      setTrackMode('exam');
      if (exam) {
        const matched = INDIAN_EXAMS.find((e) => e.id === exam || e.label === exam);
        setExamFilter(matched ? matched.label : exam);
      }
      setMode('practice');
    } else if (cat || track === 'subject') {
      setTrackMode('subject');
      if (cat) setMainCategory(cat);
      setMode('practice');
    }
    if (topic) setSubCategory(topic);
    if (qSearch !== null && qSearch !== undefined) setSearch(qSearch);
  }, []);

  const publicPool = allQuestions;

  const availableSubCategories = useMemo(() => {
    if (mainCategory !== 'All Subjects') {
      const subj = publishedSubjects.find((s) => s.name === mainCategory);
      if (subj?.topics?.length) {
        return subj.topics.map((t) => (typeof t === 'string' ? t : t.name));
      }
    }
    const set = new Set();
    publishedSubjects.forEach((s) => {
      (s.topics || []).forEach((t) => set.add(typeof t === 'string' ? t : t.name));
    });
    return Array.from(set);
  }, [mainCategory, publishedSubjects]);

  const [sprintActive, setSprintActive] = useState(false);
  const [sprintDone, setSprintDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintBonus, setSprintBonus] = useState(0);

  const filteredQuestions = useMemo(() => {
    const basePool = mode === 'saved' ? publicPool.filter((q) => bookmarkedIds.includes(q.id)) : publicPool;
    return filterQuestionsByTrack({
      questions: basePool,
      trackMode,
      subject: mainCategory,
      subSubject: subCategory,
      stateName: stateFilter,
      examName: examFilter,
      search,
    });
  }, [publicPool, mode, trackMode, mainCategory, subCategory, stateFilter, examFilter, search, bookmarkedIds]);

  const filterSignature = `${mode}::${trackMode}::${mainCategory}::${subCategory}::${stateFilter}::${examFilter}::${search}`;
  const filteredIdsKey = useMemo(() => filteredQuestions.map((q) => q.id).join('|'), [filteredQuestions]);
  const lastFilterSigRef = useRef('');

  // Reset cycle ONLY when active filter/mode changes, or initialize when D1 initially hydrates before any solve
  useEffect(() => {
    const sigChanged = lastFilterSigRef.current !== filterSignature;
    if (!sigChanged && (selectedOpt !== null || cycleResults.length > 0)) {
      return;
    }
    lastFilterSigRef.current = filterSignature;
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    setCycleNumber(1);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, 1));
    setCycleCompleted(false);
    setCycleResults([]);
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSignature, filteredIdsKey]);

  useEffect(() => {
    if (!sprintActive) return;
    if (secondsLeft <= 0) {
      setSprintActive(false);
      setSprintDone(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sprintActive, secondsLeft]);

  useEffect(() => {
    if (sprintDone && sprintBonus === 0) {
      const earned = completeSprint(sprintCorrect, sprintIdx);
      setSprintBonus(earned);
    }
  }, [sprintDone, sprintBonus, sprintCorrect, sprintIdx, completeSprint]);

  const activeList = cycleQuestions.length > 0 ? cycleQuestions : filteredQuestions;
  const currentQ = !cycleCompleted ? activeList[currentIdx] || null : null;
  const cycleProgressPercent = computeCycleProgressPercent(cycleResults.length, activeList.length);
  const cycleCorrectCount = cycleResults.filter((r) => r.isCorrect).length;
  const cycleWrongCount = Math.max(0, cycleResults.length - cycleCorrectCount);
  const cycleAccuracy = formatAccuracyPercent(cycleCorrectCount, cycleResults.length);

  function startNextCycle() {
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    const nextCycle = cycleNumber + 1;
    setCycleNumber(nextCycle);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, nextCycle));
    setCycleCompleted(false);
    setCycleResults([]);
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
  }

  function handleOptionClick(optIndex) {
    if (!currentQ || selectedOpt !== null || cycleCompleted) return;
    setSelectedOpt(optIndex);
    const res = answerQuestion(currentQ, optIndex, { cycle: cycleNumber });
    setFeedback(res);
    setCycleResults((prev) => [...prev, { questionId: currentQ.id, isCorrect: res.isCorrect }]);

    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    const total = activeList.length;
    autoNextTimerRef.current = setTimeout(() => {
      if (currentIdx + 1 >= total) {
        setCycleCompleted(true);
      } else {
        setCurrentIdx((i) => i + 1);
      }
      setSelectedOpt(null);
      setFeedback(null);
    }, 1200);
  }

  function prevQuestion() {
    if (activeList.length === 0 || currentIdx <= 0) return;
    if (autoNextTimerRef.current) clearTimeout(autoNextTimerRef.current);
    setCurrentIdx((i) => Math.max(0, i - 1));
    setSelectedOpt(null);
    setFeedback(null);
  }

  function startSprint() {
    setSprintActive(true);
    setSprintDone(false);
    setSecondsLeft(60);
    setSprintIdx(0);
    setSprintCorrect(0);
    setSprintBonus(0);
    trackQuizStart({ mode: 'sprint', subject: mainCategory });
  }

  const sprintPool = filteredQuestions.length > 0 ? filteredQuestions : publicPool;

  const studentSubjectAttempts = useMemo(() => {
    const map = {};
    for (const a of attemptHistory || []) {
      const cat = a.mainCategory || 'General Knowledge';
      map[cat] = (map[cat] || 0) + 1;
    }
    return map;
  }, [attemptHistory]);

  const allStateEntries = useMemo(() => {
    const list = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES];
    return list.map((name) => {
      const meta = INDIAN_STATE_METADATA[name] || { type: 'State', region: 'India', capital: 'India' };
      return { name, ...meta };
    });
  }, []);

  const visibleStateCards = useMemo(() => {
    const q = stateDirectoryQuery.trim().toLowerCase();
    return allStateEntries.filter((st) => {
      if (stateRegion !== 'All (36)' && st.region !== stateRegion) return false;
      if (q && !st.name.toLowerCase().includes(q) && !st.capital.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allStateEntries, stateRegion, stateDirectoryQuery]);

  const examCards = useMemo(() => {
    return INDIAN_EXAMS.filter((ex) => ex.id !== 'all');
  }, []);

  function scrollToArena() {
    if (typeof document !== 'undefined') {
      document.getElementById('quiz-arena')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handlePickSubjectCard(subjectName) {
    setTrackMode('subject');
    setMainCategory(subjectName);
    setSubCategory('All Sub-Subjects');
    setMode('practice');
    scrollToArena();
  }

  function handlePickStateCard(stateName) {
    setTrackMode('state');
    setStateFilter(stateName);
    setMode('practice');
    scrollToArena();
  }

  function handlePickExamCard(examLabel) {
    setTrackMode('exam');
    setExamFilter(examLabel);
    setMode('practice');
    scrollToArena();
  }

  function handleSprintAnswer(optIndex) {
    const sprintList = sprintPool.slice(0, 8);
    const q = sprintList[sprintIdx];
    if (!q) return;
    if (optIndex === q.correctIndex) {
      setSprintCorrect((c) => c + 1);
    }
    if (sprintIdx + 1 >= Math.min(8, sprintPool.length)) {
      setSprintActive(false);
      setSprintDone(true);
    } else {
      setSprintIdx((i) => i + 1);
    }
  }

  const keys = ['A', 'B', 'C', 'D'];
  const catIcons = {
    'Current Affairs': '📰',
    'Languages & Literature': '📖',
    'Mathematics & Reasoning': '📐',
    'Science & Technology': '🔬',
    'History & Heritage': '🏛️',
    'Geography & Environment': '🌍',
    'Indian Studies & Politics': '🇮🇳',
    'Economics & Finance': '💰',
    'Engineering & Applied Science': '⚙️',
    'Sports & Awards': '🏆',
    'International Studies': '🌐',
    'General Knowledge': '📚',
  };

  return (
    <>
      <Suspense fallback={null}>
        <PracticeQuerySync previewMode={previewMode} onApplyParams={handleApplyQueryParams} />
      </Suspense>
      {/* SECTION 1: Clean Compact Hero Band & Live XP Rank Card */}
      <section className="hero-band" style={{ padding: '34px 0 28px' }}>
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>SUBJECT • STATE • EXAM PRACTICE</span>
            </div>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)' }}>
              Practice GK by <span>Subject, State &amp; Exam</span>
            </h1>
            <p className="hero-sub" style={{ marginBottom: 18 }}>
              Pick any Subject ({publishedSubjects.length}), Indian State or UT (36), or Competitive Exam (9), answer instantly with solutions, and earn XP to level up.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setTrackMode('subject');
                  scrollToArena();
                }}
              >
                <BookOpen size={15} /> Subject Practice
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setTrackMode('state');
                  setShowExplorerGrid(true);
                  document.getElementById('practice-explorer')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <MapPin size={15} /> State GK (36)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setTrackMode('exam');
                  setShowExplorerGrid(true);
                  document.getElementById('practice-explorer')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <GraduationCap size={15} /> Exam Prep (9)
              </button>
              <Link href="/portal/free/" className="btn btn-gold">
                <Timer size={15} /> Mock Tests
              </Link>
            </div>
          </div>

          <div className="xp-card">
            <div className="xp-top">
              <div>
                <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase' }}>
                  Your Current Rank
                </div>
                <div className="xp-level-title">
                  {levelInfo.current.badge} Lv.{levelInfo.current.level}: {levelInfo.current.title}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.2)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#fbbf24',
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 800,
                }}
              >
                {points} XP
              </div>
            </div>

            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelInfo.progressPercent}%` }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#cbd5e1' }}>
              <span>{levelInfo.progressPercent}% to next level</span>
              <span>
                {levelInfo.next
                  ? `${levelInfo.pointsToNext} pts to Lv.${levelInfo.next.level}`
                  : 'Top Level!'}
              </span>
            </div>

            <div className="xp-stats-row">
              <div>
                <div className="xp-stat-val">{studentStats.attempted}</div>
                <div className="xp-stat-lbl">Attempted</div>
              </div>
              <div>
                <div className="xp-stat-val">{studentStats.accuracy}%</div>
                <div className="xp-stat-lbl">Accuracy</div>
              </div>
              <div>
                <div className="xp-stat-val">🔥 {bestStreak}</div>
                <div className="xp-stat-lbl">Best Streak</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SIMPLE & CLEAN 3-TRACK EXPLORER (SUBJECT • STATE • EXAM) */}
      <section style={{ padding: '26px 0 8px' }} id="practice-explorer" aria-label="Practice Categories Explorer">
        <div className="container">
          <div
            className="quiz-card"
            style={{
              padding: '20px 22px',
              background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.05), rgba(245, 158, 11, 0.04))',
              borderColor: 'rgba(37, 99, 235, 0.24)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: showExplorerGrid ? 16 : 0 }}>
              <div>
                <span className="q-pill subj" style={{ marginBottom: 6, display: 'inline-block' }}>
                  3 PRACTICE MODES
                </span>
                <h2 style={{ fontSize: 'clamp(1.2rem, 2vw, 1.5rem)', margin: '2px 0 0', color: 'var(--text-strong)' }}>
                  {trackMode === 'subject'
                    ? `Subject-Wise Practice (${publishedSubjects.length} Subjects)`
                    : trackMode === 'state'
                    ? 'State-Wise Practice (All 28 States & 8 UTs)'
                    : 'Exam-Wise Practice (9 Indian Competitive Exams)'}
                </h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div className="mode-tabs" role="tablist" aria-label="Practice Track Type" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    className={`mode-btn ${trackMode === 'subject' ? 'active' : ''}`}
                    onClick={() => {
                      setTrackMode('subject');
                      setMode('practice');
                      setShowExplorerGrid(true);
                    }}
                  >
                    <BookOpen size={15} /> Subject ({publishedSubjects.length})
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${trackMode === 'state' ? 'active' : ''}`}
                    onClick={() => {
                      setTrackMode('state');
                      setMode('practice');
                      setShowExplorerGrid(true);
                    }}
                  >
                    <MapPin size={15} /> State (36)
                  </button>
                  <button
                    type="button"
                    className={`mode-btn ${trackMode === 'exam' ? 'active' : ''}`}
                    onClick={() => {
                      setTrackMode('exam');
                      setMode('practice');
                      setShowExplorerGrid(true);
                    }}
                  >
                    <GraduationCap size={15} /> Exam (9)
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                  onClick={() => setShowExplorerGrid((v) => !v)}
                >
                  {showExplorerGrid ? 'Hide Cards' : 'Browse Cards'}
                </button>
              </div>
            </div>

            {showExplorerGrid && trackMode === 'subject' && (
              <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 14 }}>
                {publishedSubjects.map((subj, idx) => {
                  const accents = ['#2563eb', '#059669', '#d97706', '#7c3aed'];
                  const accent = accents[idx % accents.length];
                  const isActive = mainCategory === subj.name;
                  return (
                    <div
                      key={subj.id}
                      className="mock-card"
                      style={{
                        padding: 16,
                        borderTop: `4px solid ${accent}`,
                        gap: 10,
                        boxShadow: isActive ? `0 0 0 2px ${accent}` : undefined,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: '1.35rem' }}>{subj.icon || catIcons[subj.name] || '📘'}</span>
                          <span className="q-pill exam">
                            {studentSubjectAttempts[subj.name]
                              ? `${studentSubjectAttempts[subj.name]} Attempted`
                              : 'Unlimited Practice'}
                          </span>
                        </div>
                        <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem', color: 'var(--text-strong)' }}>{subj.name}</h3>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                          {subj.description}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '7px 12px', fontSize: '0.8rem', background: accent, flex: 1 }}
                          onClick={() => handlePickSubjectCard(subj.name)}
                        >
                          <Zap size={13} /> Practice
                        </button>
                        <Link
                          href={`/portal/free/?subject=${encodeURIComponent(subj.name)}`}
                          className="btn btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                        >
                          Mock
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {showExplorerGrid && trackMode === 'state' && (
              <div style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div className="category-ribbon" style={{ marginBottom: 0 }}>
                    {STATE_REGIONS.map((reg) => (
                      <button
                        key={reg}
                        type="button"
                        className={`cat-chip ${stateRegion === reg ? 'active' : ''}`}
                        onClick={() => setStateRegion(reg)}
                      >
                        {reg}
                      </button>
                    ))}
                  </div>
                  <div style={{ position: 'relative', minWidth: 210 }}>
                    <Search size={14} style={{ position: 'absolute', left: 11, top: 12, color: '#64748b' }} />
                    <input
                      type="text"
                      className="filter-input"
                      style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: '0.84rem' }}
                      placeholder="Find state or capital..."
                      value={stateDirectoryQuery}
                      onChange={(e) => setStateDirectoryQuery(e.target.value)}
                      aria-label="Filter states or capitals"
                    />
                  </div>
                </div>

                <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
                  {visibleStateCards.map((st, idx) => {
                    const accents = ['#0284c7', '#059669', '#2563eb', '#d97706'];
                    const accent = st.type === 'UT' ? '#7c3aed' : accents[idx % accents.length];
                    const isSelected = stateFilter === st.name;
                    return (
                      <div
                        key={st.name}
                        className="mock-card"
                        style={{
                          padding: 16,
                          borderTop: `4px solid ${accent}`,
                          gap: 10,
                          boxShadow: isSelected ? `0 0 0 2px ${accent}` : undefined,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                            <span className="q-pill subj">
                              {st.type === 'UT' ? 'Union Territory' : st.region}
                            </span>
                            <span className="q-pill exam">State GK</span>
                          </div>
                          <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--text-strong)' }}>{st.name}</h3>
                          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>
                            Capital: <strong style={{ color: 'var(--text-body)' }}>{st.capital}</strong>
                          </p>
                        </div>

                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '7px 12px', fontSize: '0.8rem', background: accent, flex: 1 }}
                            onClick={() => handlePickStateCard(st.name)}
                          >
                            <Zap size={13} /> Practice
                          </button>
                          <Link
                            href={`/portal/free/?track=state&state=${encodeURIComponent(st.name)}`}
                            className="btn btn-secondary"
                            style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                          >
                            Mock
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {showExplorerGrid && trackMode === 'exam' && (
              <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))', gap: 14 }}>
                {examCards.map((ex) => {
                  const isSelected = examFilter === ex.label;
                  return (
                    <div
                      key={ex.id}
                      className="mock-card"
                      style={{
                        padding: 18,
                        borderTop: `4px solid ${ex.accent}`,
                        gap: 12,
                        boxShadow: isSelected ? `0 0 0 2px ${ex.accent}` : undefined,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <span className="q-pill subj">{ex.badge}</span>
                          <span className="q-pill exam">{ex.shortName}</span>
                        </div>
                        <h3 style={{ margin: '0 0 6px', fontSize: '1.04rem', color: 'var(--text-strong)' }}>{ex.label}</h3>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                          Focus: <strong style={{ color: 'var(--text-body)' }}>{ex.focus}</strong>
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '8px 12px', fontSize: '0.82rem', background: ex.accent, flex: 1 }}
                          onClick={() => handlePickExamCard(ex.label)}
                        >
                          <Zap size={14} /> Practice Now
                        </button>
                        <Link
                          href={`/portal/free/?track=exam&exam=${encodeURIComponent(ex.label)}`}
                          className="btn btn-secondary"
                          style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                        >
                          Timed Mock
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: SIMPLE INTERACTIVE MCQ PRACTICE ARENA */}
      <section className="arena-section" id="quiz-arena" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="quiz-card" style={{ marginBottom: 18, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: mode !== 'sprint' ? 14 : 0 }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--blue-accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {trackMode === 'state'
                    ? `State-Wise • ${stateFilter}`
                    : trackMode === 'exam'
                    ? `Exam-Wise • ${examFilter}`
                    : `Subject-Wise • ${mainCategory}`}
                </div>
                <h2 style={{ fontSize: '1.25rem', margin: '2px 0 0', color: 'var(--text-strong)' }}>
                  Interactive Practice Arena
                </h2>
                {trackMode === 'state' && stateFilter !== 'All States & UTs' && INDIAN_STATE_METADATA[stateFilter] && (
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {INDIAN_STATE_METADATA[stateFilter].type} • Region: <strong>{INDIAN_STATE_METADATA[stateFilter].region}</strong> • Capital: <strong>{INDIAN_STATE_METADATA[stateFilter].capital}</strong>
                  </p>
                )}
                {trackMode === 'exam' && (() => {
                  const activeEx = INDIAN_EXAMS.find((e) => e.label === examFilter);
                  return activeEx ? (
                    <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {activeEx.badge} • Focus: <strong>{activeEx.focus}</strong>
                    </p>
                  ) : null;
                })()}
              </div>

              <div className="mode-tabs" role="tablist" style={{ marginBottom: 0 }}>
                <button type="button" className={`mode-btn ${mode === 'practice' ? 'active' : ''}`} onClick={() => setMode('practice')}>
                  <CheckCircle2 size={15} /> Practice (Cycle {cycleNumber})
                </button>
                <button type="button" className={`mode-btn ${mode === 'sprint' ? 'active' : ''}`} onClick={() => setMode('sprint')}>
                  <Timer size={15} /> Rapid Sprint
                </button>
                <button type="button" className={`mode-btn ${mode === 'saved' ? 'active' : ''}`} onClick={() => setMode('saved')}>
                  <Bookmark size={15} /> Saved ({bookmarkedIds.length})
                </button>
              </div>
            </div>

            {/* STUDENT PERSONAL PRACTICE STATISTICS STRIP (No DB Question Bank Counts) */}
            {mode !== 'sprint' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 10,
                  marginBottom: 14,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>Attempted</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-strong)' }}>{studentStats.attempted}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>Correct</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#059669' }}>{studentStats.correct}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Wrong</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#dc2626' }}>{studentStats.wrong}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--blue-accent)', textTransform: 'uppercase' }}>Accuracy</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--blue-accent)' }}>{studentStats.accuracy}%</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>Cycle Progress</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#d97706' }}>{cycleProgressPercent}%</div>
                </div>
              </div>
            )}

            {mode !== 'sprint' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearch((s) => s.trim());
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Search questions..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search MCQs"
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '10px 14px', flexShrink: 0 }} aria-label="Search">
                    <Search size={15} />
                  </button>
                </div>

                {trackMode === 'subject' && (
                  <>
                    <select
                      className="filter-select"
                      value={mainCategory}
                      onChange={(e) => {
                        setMainCategory(e.target.value);
                        setSubCategory('All Sub-Subjects');
                      }}
                      aria-label="Filter by Subject"
                    >
                      <option value="All Subjects">All {publishedSubjects.length} Subjects</option>
                      {publishedSubjects.map((s) => (
                        <option key={s.id} value={s.name}>{s.icon} {s.name}</option>
                      ))}
                    </select>
                    <select className="filter-select" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} aria-label="Filter by Sub-Subject">
                      <option value="All Sub-Subjects">All Sub-Subjects</option>
                      {availableSubCategories.map((sc) => (
                        <option key={sc} value={sc}>{sc}</option>
                      ))}
                    </select>
                  </>
                )}

                {trackMode === 'state' && (
                  <select className="filter-select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} aria-label="Filter by State or Union Territory">
                    <option value="All States & UTs">All 28 States &amp; 8 UTs</option>
                    <optgroup label="28 Indian States">
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </optgroup>
                    <optgroup label="8 Union Territories">
                      {INDIAN_UNION_TERRITORIES.map((ut) => (
                        <option key={ut} value={ut}>{ut}</option>
                      ))}
                    </optgroup>
                  </select>
                )}

                {trackMode === 'exam' && (
                  <select className="filter-select" value={examFilter} onChange={(e) => setExamFilter(e.target.value)} aria-label="Filter by Indian Exam">
                    {INDIAN_EXAMS.map((ex) => (
                      <option key={ex.id} value={ex.label}>{ex.label}</option>
                    ))}
                  </select>
                )}
              </form>
            )}
          </div>

          {mode !== 'sprint' && (
            <>
              {cycleCompleted && activeList.length > 0 ? (
                <div className="quiz-card" style={{ textAlign: 'center', padding: '42px 24px', borderTop: '4px solid #10b981' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🎉</div>
                  <span className="q-pill subj" style={{ marginBottom: 10, display: 'inline-block' }}>
                    Cycle {cycleNumber} Finished
                  </span>
                  <h3 style={{ fontSize: '1.55rem', color: 'var(--text-strong)', margin: '4px 0 8px' }}>
                    Practice Completed!
                  </h3>
                  <p style={{ color: 'var(--muted)', maxWidth: 480, margin: '0 auto 20px' }}>
                    You completed every question in this practice round. Start a fresh randomized round to reinforce your accuracy and streaks!
                  </p>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))',
                      gap: 10,
                      maxWidth: 520,
                      margin: '0 auto 22px',
                      padding: 14,
                      borderRadius: 12,
                      background: 'var(--surface-soft)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700 }}>CYCLE ATTEMPTS</div>
                      <strong style={{ fontSize: '1.2rem' }}>{cycleResults.length}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>CORRECT</div>
                      <strong style={{ fontSize: '1.2rem', color: '#059669' }}>{cycleCorrectCount}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#dc2626', fontWeight: 700 }}>WRONG</div>
                      <strong style={{ fontSize: '1.2rem', color: '#dc2626' }}>{cycleWrongCount}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--blue-accent)', fontWeight: 700 }}>CYCLE ACCURACY</div>
                      <strong style={{ fontSize: '1.2rem', color: 'var(--blue-accent)' }}>{cycleAccuracy}%</strong>
                    </div>
                  </div>

                  <button type="button" className="btn btn-primary" style={{ padding: '11px 22px', fontSize: '0.96rem' }} onClick={startNextCycle}>
                    <RotateCcw size={16} /> Practice Again (Cycle {cycleNumber + 1})
                  </button>
                </div>
              ) : currentQ ? (
                <div
                  className="quiz-card"
                  style={{
                    borderTop: `4px solid ${
                      trackMode === 'state' ? '#0284c7' : trackMode === 'exam' ? '#7c3aed' : 'var(--blue-accent)'
                    }`,
                  }}
                >
                  <div className="q-progress-track" aria-hidden="true">
                    <div className="q-progress-fill" style={{ width: `${cycleProgressPercent}%` }} />
                  </div>
                  <div className="quiz-meta">
                    <div className="quiz-badges">
                      <span className="q-pill subj">
                        {currentQ.mainCategory ? `${currentQ.mainCategory} › ${currentQ.subCategory || currentQ.subject}` : currentQ.subject}
                      </span>
                      {currentQ.stateTag && <span className="q-pill exam">{currentQ.stateTag}</span>}
                      {currentQ.exam && <span className="q-pill exam">{currentQ.exam}</span>}
                      <span className="q-pill exam">
                        Cycle {cycleNumber} • Q {currentIdx + 1}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                      onClick={() => toggleBookmark(currentQ.id)}
                    >
                      <Bookmark
                        size={15}
                        fill={bookmarkedIds.includes(currentQ.id) ? '#f59e0b' : 'none'}
                        color={bookmarkedIds.includes(currentQ.id) ? '#d97706' : 'currentColor'}
                      />
                      <span>{bookmarkedIds.includes(currentQ.id) ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>

                  <div className="q-text">{currentQ.question}</div>

                  <div className="options-grid">
                    {currentQ.options.map((opt, idx) => {
                      let cls = 'opt-btn';
                      if (selectedOpt !== null) {
                        if (idx === currentQ.correctIndex) cls += ' correct';
                        else if (idx === selectedOpt) cls += ' wrong';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={cls}
                          disabled={selectedOpt !== null}
                          onClick={() => handleOptionClick(idx)}
                        >
                          <span className="opt-key">{keys[idx]}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {feedback && (
                    <div
                      className="explanation-box"
                      style={{
                        background: feedback.isCorrect ? 'var(--green-soft)' : 'var(--red-soft)',
                        borderLeftColor: feedback.isCorrect ? '#10b981' : '#ef4444',
                        color: 'var(--text)',
                      }}
                    >
                      <div style={{ fontWeight: 800, marginBottom: 4 }}>
                        {feedback.isCorrect
                          ? `Correct! ${feedback.earnedPoints > 0 ? `+${feedback.earnedPoints} Points earned!` : '(Already solved for points)'}${streak >= 3 ? ` 🔥 ${streak} Streak!` : ''}`
                          : `Incorrect — Correct Answer is ${keys[currentQ.correctIndex]}.`}
                      </div>
                      <div>{currentQ.explanation}</div>
                    </div>
                  )}

                  <div className="quiz-footer">
                    <button type="button" className="btn btn-secondary" onClick={prevQuestion}>
                      <ArrowLeft size={16} /> Previous
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <Link
                        href={
                          trackMode === 'state' && stateFilter !== 'All States & UTs'
                            ? `/portal/free/?track=state&state=${encodeURIComponent(stateFilter)}`
                            : trackMode === 'exam' && examFilter !== 'All Indian Exams'
                            ? `/portal/free/?track=exam&exam=${encodeURIComponent(examFilter)}`
                            : mainCategory !== 'All Subjects'
                            ? `/portal/free/?subject=${encodeURIComponent(mainCategory)}`
                            : '/portal/free/'
                        }
                        className="btn btn-secondary"
                        style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                      >
                        <Timer size={14} /> Timed Mock →
                      </Link>
                      <span className="pill">
                        {selectedOpt !== null ? 'Loading next MCQ...' : 'Select an option to auto-advance'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="quiz-card" style={{ textAlign: 'center', padding: 48 }}>
                  <h3 style={{ color: '#0f2744', marginBottom: 8 }}>No MCQs Matched Your Filter</h3>
                  <p style={{ color: '#64748b', marginBottom: 18 }}>
                    {mode === 'saved'
                      ? 'Click Save on any question while practising to build your personal revision list.'
                      : 'Try clearing your search or selecting another subject, state, or exam.'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setMode('practice');
                      setMainCategory('All Subjects');
                      setSubCategory('All Sub-Subjects');
                      setStateFilter('All States & UTs');
                      setExamFilter('All Indian Exams');
                      setSearch('');
                    }}
                  >
                    <RotateCcw size={16} /> Show All
                  </button>
                </div>
              )}
            </>
          )}

          {mode === 'sprint' && (
            <div className="quiz-card">
              <div className="quiz-meta">
                <div>
                  <h2 style={{ fontSize: '1.35rem', color: '#0f2744' }}>1-Minute Rapid Sprint</h2>
                  <p style={{ fontSize: '0.9rem', color: '#64748b' }}>
                    Solve up to 8 MCQs in 60 seconds and earn bonus points!
                  </p>
                </div>
                <div className="hud-pill points" style={{ fontSize: '1rem', padding: '8px 16px' }}>
                  <Timer size={16} /> {secondsLeft}s
                </div>
              </div>

              {!sprintActive && !sprintDone && (
                <div style={{ textAlign: 'center', padding: '28px 12px' }}>
                  <p style={{ color: '#475569', marginBottom: 18 }}>
                    Ready to test your speed and accuracy? Earn +10 pts per correct answer plus a +20 pt speed bonus!
                  </p>
                  <button type="button" className="btn btn-gold" onClick={startSprint}>
                    <Flame size={17} /> Start 1-Minute Challenge
                  </button>
                </div>
              )}

              {sprintActive && sprintPool[sprintIdx % sprintPool.length] && (
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--blue-accent)', marginBottom: 8 }}>
                    Sprint Question {sprintIdx + 1} of {Math.min(8, sprintPool.length)}
                  </div>
                  <div className="q-text">{sprintPool[sprintIdx % sprintPool.length].question}</div>
                  <div className="options-grid">
                    {sprintPool[sprintIdx % sprintPool.length].options.map((opt, idx) => (
                      <button key={idx} type="button" className="opt-btn" onClick={() => handleSprintAnswer(idx)}>
                        <span className="opt-key">{keys[idx]}</span>
                        <span>{opt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sprintDone && (
                <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🏆</div>
                  <h3 style={{ fontSize: '1.4rem', color: 'var(--text-strong)', marginBottom: 6 }}>
                    Sprint Complete! Score: {sprintCorrect} / {Math.min(8, sprintPool.length)}
                  </h3>
                  <p style={{ color: '#10b981', fontWeight: 700, marginBottom: 18 }}>
                    +{sprintBonus} Bonus Points added to your profile!
                  </p>
                  <button type="button" className="btn btn-gold" onClick={startSprint}>
                    <RotateCcw size={16} /> Play Again
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="roadmap-banner">
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                Level-Up Progression
              </div>
              <h2 style={{ fontSize: '1.35rem', color: '#ffffff', marginBottom: 8 }}>
                Climb from Curious Learner to Grandmaster Aspirant
              </h2>
              <div className="roadmap-steps">
                {LEVELS.slice(0, 4).map((lv) => (
                  <span key={lv.level} className="roadmap-pill">
                    {lv.badge} Lv.{lv.level} {lv.title}
                  </span>
                ))}
                <span className="roadmap-pill">👑 Lv.7 Grandmaster (1,200+ pts)</span>
              </div>
            </div>
            <Link href="/levels/" className="btn btn-gold">
              <Trophy size={16} /> View Levels
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
