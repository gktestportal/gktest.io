'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  GraduationCap,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_STATE_METADATA,
  INDIAN_UNION_TERRITORIES,
  STATE_REGIONS,
  filterQuestionsByTrack,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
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
    bestStreak,
    bookmarkedIds,
    levelInfo,
    answerQuestion,
    toggleBookmark,
  } = useQuiz();

  const [mode, setMode] = useState('practice'); // 'practice' | 'saved'
  const [trackMode, setTrackMode] = useState('subject'); // 'subject' | 'state' | 'exam'
  const [mainCategory, setMainCategory] = useState('All Subjects');
  const [subCategory, setSubCategory] = useState('All Sub-Subjects');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [examFilter, setExamFilter] = useState('All Indian Exams');
  const [search, setSearch] = useState('');
  const [stateRegion, setStateRegion] = useState('All (36)');
  const [stateDirectoryQuery, setStateDirectoryQuery] = useState('');
  const [showExplorerGrid, setShowExplorerGrid] = useState(false);

  const [cycleNumber, setCycleNumber] = useState(1);
  const [cycleQuestions, setCycleQuestions] = useState([]);
  const [cycleCompleted, setCycleCompleted] = useState(false);
  const [cycleResults, setCycleResults] = useState([]);
  const [cycleAnswersMap, setCycleAnswersMap] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);

  const activeCardRef = useRef(null);
  const completedCardRef = useRef(null);

  const handleApplyQueryParams = React.useCallback(({ track, cat, topic, state, exam, qSearch }) => {
    if (track === 'state' || state) {
      setTrackMode('state');
      if (state) setStateFilter(state);
      setMode('practice');
      setShowExplorerGrid(false);
    } else if (track === 'exam' || exam) {
      setTrackMode('exam');
      if (exam) {
        const matched = INDIAN_EXAMS.find((e) => e.id === exam || e.label === exam);
        setExamFilter(matched ? matched.label : exam);
      }
      setMode('practice');
      setShowExplorerGrid(false);
    } else if (cat || track === 'subject') {
      setTrackMode('subject');
      if (cat) setMainCategory(cat);
      setMode('practice');
      if (cat) setShowExplorerGrid(false);
    }
    if (topic) setSubCategory(topic);
    if (qSearch !== null && qSearch !== undefined) setSearch(qSearch);
  }, []);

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

  const filteredQuestions = useMemo(() => {
    const basePool = mode === 'saved' ? allQuestions.filter((q) => bookmarkedIds.includes(q.id)) : allQuestions;
    return filterQuestionsByTrack({
      questions: basePool,
      trackMode,
      subject: mainCategory,
      subSubject: subCategory,
      stateName: stateFilter,
      examName: examFilter,
      search,
    });
  }, [allQuestions, mode, trackMode, mainCategory, subCategory, stateFilter, examFilter, search, bookmarkedIds]);

  const filterSignature = `${mode}::${trackMode}::${mainCategory}::${subCategory}::${stateFilter}::${examFilter}::${search}`;
  const filteredIdsKey = useMemo(() => filteredQuestions.map((q) => q.id).join('|'), [filteredQuestions]);
  const lastFilterSigRef = useRef('');

  useEffect(() => {
    const sigChanged = lastFilterSigRef.current !== filterSignature;
    if (!sigChanged && cycleResults.length > 0) return;
    lastFilterSigRef.current = filterSignature;
    setCycleNumber(1);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, 1));
    setCycleCompleted(false);
    setCycleResults([]);
    setCycleAnswersMap({});
    setCurrentIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSignature, filteredIdsKey]);

  // Immediate smooth auto-scroll to next question (zero timer delay)
  useEffect(() => {
    if (cycleResults.length === 0) return;
    const raf = requestAnimationFrame(() => {
      if (cycleCompleted) {
        completedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        activeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [currentIdx, cycleCompleted, cycleResults.length]);

  const activeList = cycleQuestions.length > 0 ? cycleQuestions : filteredQuestions;
  const visibleQuestions = activeList.slice(0, cycleCompleted ? activeList.length : currentIdx + 1);
  const cycleProgressPercent = computeCycleProgressPercent(cycleResults.length, activeList.length);
  const cycleCorrectCount = cycleResults.filter((r) => r.isCorrect).length;
  const cycleWrongCount = Math.max(0, cycleResults.length - cycleCorrectCount);
  const cycleAccuracy = formatAccuracyPercent(cycleCorrectCount, cycleResults.length);

  const studentSubjectAttempts = useMemo(() => {
    const map = {};
    for (const a of attemptHistory || []) {
      const cat = a.mainCategory || 'General Knowledge';
      map[cat] = (map[cat] || 0) + 1;
    }
    return map;
  }, [attemptHistory]);

  const visibleStateCards = useMemo(() => {
    const list = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES].map((name) => ({
      name,
      ...(INDIAN_STATE_METADATA[name] || { type: 'State', region: 'India', capital: 'India' }),
    }));
    const q = stateDirectoryQuery.trim().toLowerCase();
    return list.filter((st) => {
      if (stateRegion !== 'All (36)' && st.region !== stateRegion) return false;
      if (q && !st.name.toLowerCase().includes(q) && !st.capital.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [stateRegion, stateDirectoryQuery]);

  const examCards = useMemo(() => INDIAN_EXAMS.filter((ex) => ex.id !== 'all'), []);

  function scrollToArena() {
    if (typeof document !== 'undefined') {
      document.getElementById('quiz-arena')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function startNextCycle() {
    const nextCycle = cycleNumber + 1;
    setCycleNumber(nextCycle);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, nextCycle));
    setCycleCompleted(false);
    setCycleResults([]);
    setCycleAnswersMap({});
    setCurrentIdx(0);
    requestAnimationFrame(() => scrollToArena());
  }

  function handleOptionClick(qIndex, qObj, optIndex) {
    if (!qObj || cycleAnswersMap[qIndex] || cycleCompleted) return;
    const res = answerQuestion(qObj, optIndex, { cycle: cycleNumber });
    setCycleAnswersMap((prev) => ({
      ...prev,
      [qIndex]: {
        optIndex,
        isCorrect: res.isCorrect,
        earnedPoints: res.earnedPoints,
      },
    }));
    setCycleResults((prev) => [...prev, { questionId: qObj.id, isCorrect: res.isCorrect }]);

    const total = activeList.length;
    if (qIndex + 1 >= total) {
      setCycleCompleted(true);
    } else if (qIndex + 1 > currentIdx) {
      setCurrentIdx(qIndex + 1);
    }
  }

  function handlePickSubjectCard(subjectName) {
    setTrackMode('subject');
    setMainCategory(subjectName);
    setSubCategory('All Sub-Subjects');
    setMode('practice');
    setShowExplorerGrid(false);
    requestAnimationFrame(() => scrollToArena());
  }

  function handlePickStateCard(stateName) {
    setTrackMode('state');
    setStateFilter(stateName);
    setMode('practice');
    setShowExplorerGrid(false);
    requestAnimationFrame(() => scrollToArena());
  }

  function handlePickExamCard(examLabel) {
    setTrackMode('exam');
    setExamFilter(examLabel);
    setMode('practice');
    setShowExplorerGrid(false);
    requestAnimationFrame(() => scrollToArena());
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

      {/* COMPACT STUDENT HERO */}
      <section className="hero-band" style={{ padding: '20px 0 18px' }}>
        <div className="container hero-grid" style={{ gap: 18 }}>
          <div>
            <div className="hero-badge" style={{ marginBottom: 8 }}>
              <Sparkles size={13} />
              <span>UNTIMED PRACTICE • INSTANT EXPLANATIONS</span>
            </div>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)', marginBottom: 6 }}>
              Practice GK by <span>Subject, State &amp; Exam</span>
            </h1>
            <p className="hero-sub" style={{ marginBottom: 14, fontSize: '0.94rem' }}>
              Choose a track below and tap any option to see the answer instantly — zero timer pressure.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={scrollToArena}
              >
                <Zap size={15} /> Start Practising
              </button>
              <Link href="/portal/free/" className="btn btn-gold">
                <Timer size={15} /> Mock Tests
              </Link>
            </div>
          </div>

          <div className="xp-card" style={{ padding: '16px 18px' }}>
            <div className="xp-top" style={{ marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase' }}>
                  Your Rank
                </div>
                <div className="xp-level-title" style={{ fontSize: '1.05rem' }}>
                  {levelInfo.current.badge} Lv.{levelInfo.current.level}: {levelInfo.current.title}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.2)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#fbbf24',
                  padding: '5px 11px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: '0.84rem',
                }}
              >
                {points} XP
              </div>
            </div>

            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelInfo.progressPercent}%` }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#cbd5e1' }}>
              <span>{levelInfo.progressPercent}% to next level</span>
              <span>{levelInfo.next ? `${levelInfo.pointsToNext} pts to Lv.${levelInfo.next.level}` : 'Top Level!'}</span>
            </div>

            <div className="xp-stats-row" style={{ marginTop: 10, paddingTop: 10 }}>
              <div>
                <div className="xp-stat-val" style={{ fontSize: '1.05rem' }}>{studentStats.attempted}</div>
                <div className="xp-stat-lbl">Attempted</div>
              </div>
              <div>
                <div className="xp-stat-val" style={{ fontSize: '1.05rem' }}>{studentStats.accuracy}%</div>
                <div className="xp-stat-lbl">Accuracy</div>
              </div>
              <div>
                <div className="xp-stat-val" style={{ fontSize: '1.05rem' }}>🔥 {bestStreak}</div>
                <div className="xp-stat-lbl">Best Streak</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* UNIFIED PRACTICE WORKSPACE */}
      <section className="arena-section" id="quiz-arena" style={{ paddingTop: 18 }}>
        <div className="container" style={{ display: 'grid', gap: 16 }}>
          {/* Unified Mode & Filter Card */}
          <div className="quiz-card" id="practice-explorer" style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <div className="mode-tabs" role="tablist" aria-label="Practice Track Type" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`mode-btn ${trackMode === 'subject' ? 'active' : ''}`}
                  onClick={() => {
                    setTrackMode('subject');
                    setMode('practice');
                  }}
                >
                  <BookOpen size={15} /> Subject-wise
                </button>
                <button
                  type="button"
                  className={`mode-btn ${trackMode === 'state' ? 'active' : ''}`}
                  onClick={() => {
                    setTrackMode('state');
                    setMode('practice');
                  }}
                >
                  <MapPin size={15} /> State-wise
                </button>
                <button
                  type="button"
                  className={`mode-btn ${trackMode === 'exam' ? 'active' : ''}`}
                  onClick={() => {
                    setTrackMode('exam');
                    setMode('practice');
                  }}
                >
                  <GraduationCap size={15} /> Exam-wise
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  className={`mode-btn ${mode === 'saved' ? 'active' : ''}`}
                  onClick={() => setMode((m) => (m === 'saved' ? 'practice' : 'saved'))}
                >
                  <Bookmark size={14} /> Saved ({bookmarkedIds.length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                  onClick={() => setShowExplorerGrid((v) => !v)}
                >
                  {showExplorerGrid
                    ? 'Hide Directory'
                    : trackMode === 'subject'
                    ? `Browse Subjects (${publishedSubjects.length})`
                    : trackMode === 'state'
                    ? `Browse States (${INDIAN_STATES.length + INDIAN_UNION_TERRITORIES.length})`
                    : `Browse Exams (${examCards.length})`}
                </button>
              </div>
            </div>

            {/* Clean Search + Single Context Dropdown Row */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearch((s) => s.trim());
              }}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="filter-input"
                  placeholder="Search question..."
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

            {/* Compact 1-Line Personal Practice Status Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px 16px',
                padding: '9px 14px',
                borderRadius: 12,
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
                <span><strong style={{ color: 'var(--text-strong)' }}>{studentStats.attempted}</strong> <span style={{ color: 'var(--muted)' }}>Attempted</span></span>
                <span><strong style={{ color: '#059669' }}>{studentStats.correct}</strong> <span style={{ color: 'var(--muted)' }}>Correct</span></span>
                <span><strong style={{ color: '#dc2626' }}>{studentStats.wrong}</strong> <span style={{ color: 'var(--muted)' }}>Wrong</span></span>
                <span><strong style={{ color: 'var(--blue-accent)' }}>{studentStats.accuracy}%</strong> <span style={{ color: 'var(--muted)' }}>Accuracy</span></span>
              </div>
              <div style={{ fontWeight: 700, color: '#d97706' }}>
                Cycle {cycleNumber} • {cycleProgressPercent}% complete
              </div>
            </div>

            {/* Expandable Subject / State / Exam Cards */}
            {showExplorerGrid && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                {trackMode === 'subject' && (
                  <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    {publishedSubjects.map((subj, idx) => {
                      const accents = ['#2563eb', '#059669', '#d97706', '#7c3aed'];
                      const accent = accents[idx % accents.length];
                      const isActive = mainCategory === subj.name;
                      return (
                        <div
                          key={subj.id}
                          className="mock-card"
                          style={{
                            padding: 14,
                            borderTop: `4px solid ${accent}`,
                            gap: 8,
                            boxShadow: isActive ? `0 0 0 2px ${accent}` : undefined,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                              <span style={{ fontSize: '1.25rem' }}>{subj.icon || catIcons[subj.name] || '📘'}</span>
                              {studentSubjectAttempts[subj.name] ? (
                                <span className="q-pill exam">{studentSubjectAttempts[subj.name]} Tried</span>
                              ) : null}
                            </div>
                            <h3 style={{ margin: '0 0 4px', fontSize: '0.96rem', color: 'var(--text-strong)' }}>{subj.name}</h3>
                            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)', lineHeight: 1.4 }}>{subj.description}</p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '7px 12px', fontSize: '0.8rem', background: accent, width: '100%' }}
                            onClick={() => handlePickSubjectCard(subj.name)}
                          >
                            <CheckCircle2 size={14} /> Practice
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {trackMode === 'state' && (
                  <div style={{ display: 'grid', gap: 12 }}>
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
                      <input
                        type="text"
                        className="filter-input"
                        style={{ maxWidth: 220, padding: '7px 12px', fontSize: '0.84rem' }}
                        placeholder="Find state or capital..."
                        value={stateDirectoryQuery}
                        onChange={(e) => setStateDirectoryQuery(e.target.value)}
                        aria-label="Filter states or capitals"
                      />
                    </div>

                    <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: 12 }}>
                      {visibleStateCards.map((st, idx) => {
                        const accents = ['#0284c7', '#059669', '#2563eb', '#d97706'];
                        const accent = st.type === 'UT' ? '#7c3aed' : accents[idx % accents.length];
                        const isSelected = stateFilter === st.name;
                        return (
                          <div
                            key={st.name}
                            className="mock-card"
                            style={{
                              padding: 14,
                              borderTop: `4px solid ${accent}`,
                              gap: 8,
                              boxShadow: isSelected ? `0 0 0 2px ${accent}` : undefined,
                            }}
                          >
                            <div>
                              <div style={{ marginBottom: 6 }}>
                                <span className="q-pill subj">{st.type === 'UT' ? 'Union Territory' : st.region}</span>
                              </div>
                              <h3 style={{ margin: '0 0 4px', fontSize: '0.98rem', color: 'var(--text-strong)' }}>{st.name}</h3>
                              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>
                                Capital: <strong style={{ color: 'var(--text-body)' }}>{st.capital}</strong>
                              </p>
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '7px 12px', fontSize: '0.8rem', background: accent, width: '100%' }}
                              onClick={() => handlePickStateCard(st.name)}
                            >
                              <CheckCircle2 size={14} /> Practice
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {trackMode === 'exam' && (
                  <div className="mock-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
                    {examCards.map((ex) => {
                      const isSelected = examFilter === ex.label;
                      return (
                        <div
                          key={ex.id}
                          className="mock-card"
                          style={{
                            padding: 16,
                            borderTop: `4px solid ${ex.accent}`,
                            gap: 10,
                            boxShadow: isSelected ? `0 0 0 2px ${ex.accent}` : undefined,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                              <span className="q-pill subj">{ex.badge}</span>
                              <span className="q-pill exam">{ex.shortName}</span>
                            </div>
                            <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--text-strong)' }}>{ex.label}</h3>
                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.4 }}>{ex.focus}</p>
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '8px 12px', fontSize: '0.82rem', background: ex.accent, width: '100%' }}
                            onClick={() => handlePickExamCard(ex.label)}
                          >
                            <CheckCircle2 size={14} /> Practice
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* QUESTION STREAM (ZERO TIMING, INSTANT EXPLANATION, AUTO-SCROLL NEXT) */}
          {activeList.length === 0 ? (
            <div className="quiz-card" style={{ textAlign: 'center', padding: 44 }}>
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
                <RotateCcw size={16} /> Show All Questions
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {visibleQuestions.map((qItem, qIdx) => {
                const ans = cycleAnswersMap[qIdx];
                const isCurrent = !cycleCompleted && qIdx === currentIdx;
                const borderColor = trackMode === 'state' ? '#0284c7' : trackMode === 'exam' ? '#7c3aed' : 'var(--blue-accent)';
                return (
                  <div
                    key={`${qItem.id}-${qIdx}`}
                    ref={isCurrent ? activeCardRef : undefined}
                    className="quiz-card"
                    style={{
                      borderTop: `4px solid ${ans ? (ans.isCorrect ? '#10b981' : '#ef4444') : borderColor}`,
                    }}
                  >
                    {isCurrent && (
                      <div className="q-progress-track" aria-hidden="true">
                        <div className="q-progress-fill" style={{ width: `${cycleProgressPercent}%` }} />
                      </div>
                    )}
                    <div className="quiz-meta">
                      <div className="quiz-badges">
                        <span className="q-pill subj">
                          {qItem.mainCategory ? `${qItem.mainCategory} › ${qItem.subCategory || qItem.subject}` : qItem.subject}
                        </span>
                        {qItem.stateTag && <span className="q-pill exam">{qItem.stateTag}</span>}
                        <span className="q-pill exam">
                          Cycle {cycleNumber} • Q {qIdx + 1}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                        onClick={() => toggleBookmark(qItem.id)}
                      >
                        <Bookmark
                          size={15}
                          fill={bookmarkedIds.includes(qItem.id) ? '#f59e0b' : 'none'}
                          color={bookmarkedIds.includes(qItem.id) ? '#d97706' : 'currentColor'}
                        />
                        <span>{bookmarkedIds.includes(qItem.id) ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>

                    <div className="q-text">{qItem.question}</div>

                    <div className="options-grid">
                      {(qItem.options || []).map((opt, optIdx) => {
                        let cls = 'opt-btn';
                        if (ans) {
                          if (optIdx === qItem.correctIndex) cls += ' correct';
                          else if (optIdx === ans.optIndex) cls += ' wrong';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            className={cls}
                            disabled={Boolean(ans)}
                            onClick={() => handleOptionClick(qIdx, qItem, optIdx)}
                          >
                            <span className="opt-key">{keys[optIdx]}</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {ans && (
                      <div
                        className="explanation-box"
                        style={{
                          background: ans.isCorrect ? 'var(--green-soft)' : 'var(--red-soft)',
                          borderLeftColor: ans.isCorrect ? '#10b981' : '#ef4444',
                          color: 'var(--text)',
                        }}
                      >
                        <div style={{ fontWeight: 800, marginBottom: 4 }}>
                          {ans.isCorrect
                            ? `Correct! ${ans.earnedPoints > 0 ? `+${ans.earnedPoints} Points earned!` : '(Solved)'}`
                            : `Incorrect — Correct Answer is ${keys[qItem.correctIndex]}.`}
                        </div>
                        {qItem.explanation && <div>{qItem.explanation}</div>}
                      </div>
                    )}
                  </div>
                );
              })}

              {cycleCompleted && (
                <div
                  ref={completedCardRef}
                  className="quiz-card"
                  style={{ textAlign: 'center', padding: '40px 24px', borderTop: '4px solid #10b981' }}
                >
                  <div style={{ fontSize: '2.4rem', marginBottom: 8 }}>🎉</div>
                  <h3 style={{ fontSize: '1.5rem', color: 'var(--text-strong)', margin: '0 0 8px' }}>
                    Practice Completed!
                  </h3>
                  <p style={{ color: 'var(--muted)', maxWidth: 460, margin: '0 auto 20px' }}>
                    Cycle {cycleNumber} complete ({cycleResults.length} attempted • {cycleCorrectCount} correct • {cycleWrongCount} wrong • {cycleAccuracy}% accuracy).
                  </p>
                  <button type="button" className="btn btn-primary" style={{ padding: '11px 22px', fontSize: '0.96rem' }} onClick={startNextCycle}>
                    <RotateCcw size={16} /> Practice Again (Cycle {cycleNumber + 1})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
