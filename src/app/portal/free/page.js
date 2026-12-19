'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  GraduationCap,
  MapPin,
  Newspaper,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_POINTS } from '@/data/questions';
import {
  filterQuestionsByTrack,
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { fetchPortalResources } from '@/lib/portalStore';
import {
  buildCycleQuestionList,
  computeCycleProgressPercent,
  formatAccuracyPercent,
} from '@/lib/practiceCycle';

export default function PracticeHubPage() {
  const {
    allQuestions,
    publishedSubjects,
    accessContext,
    points,
    studentStats,
    solvedIds,
    correctIds,
    streak,
    bookmarkedIds,
    levelInfo,
    answerQuestion,
    completeSprint,
    toggleBookmark,
  } = useQuiz();

  const [activeTab, setActiveTab] = useState('mocks'); // 'mocks' | 'practice' | 'subjects' | 'materials' | 'progress'
  const [practiceTrack, setPracticeTrack] = useState('subject'); // 'subject' | 'state' | 'exam'
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [topicFilter, setTopicFilter] = useState('All Sub-Subjects');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [examFilter, setExamFilter] = useState('All Indian Exams');
  const [searchQuery, setSearchQuery] = useState('');
  const [practiceCycle, setPracticeCycle] = useState(1);
  const [cycleQuestions, setCycleQuestions] = useState([]);
  const [cycleDone, setCycleDone] = useState(false);
  const [cycleAttempts, setCycleAttempts] = useState([]);
  const [practiceAnswersMap, setPracticeAnswersMap] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [resources, setResources] = useState({ materials: [], mockTests: [] });

  // Custom Mock Builder state (3 Types: Subject Wise, State Wise, Exam Wise)
  const [mockTrackType, setMockTrackType] = useState('subject'); // 'subject' | 'state' | 'exam'
  const [customSubject, setCustomSubject] = useState('All Subjects');
  const [customSubSubject, setCustomSubSubject] = useState('All Sub-Subjects');
  const [customState, setCustomState] = useState('All States & UTs');
  const [customExam, setCustomExam] = useState('All Indian Exams');
  const [customCount, setCustomCount] = useState(10);
  const [customMinutes, setCustomMinutes] = useState(10);

  // CBT Timed Mock Test Runner state
  const [runningMock, setRunningMock] = useState(null);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState({});
  const [markedReview, setMarkedReview] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [mockDurationSec, setMockDurationSec] = useState(0);
  const [mockFinished, setMockFinished] = useState(false);

  const practiceActiveCardRef = useRef(null);
  const practiceDoneCardRef = useRef(null);
  const mockAutoRef = useRef(null);

  useEffect(() => {
    return () => {
      if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const track = params.get('track');
      const sub = params.get('subject');
      const st = params.get('state');
      const ex = params.get('exam');
      if (track === 'state' || st) {
        setMockTrackType('state');
        setPracticeTrack('state');
        if (st) {
          setCustomState(st);
          setStateFilter(st);
        }
        setActiveTab('mocks');
      } else if (track === 'exam' || ex) {
        setMockTrackType('exam');
        setPracticeTrack('exam');
        if (ex) {
          const matched = INDIAN_EXAMS.find((e) => e.id === ex || e.label === ex);
          const resolved = matched ? matched.label : ex;
          setCustomExam(resolved);
          setExamFilter(resolved);
        }
        setActiveTab('mocks');
      } else if (sub) {
        setPracticeTrack('subject');
        setSubjectFilter(sub);
        setCustomSubject(sub);
        setActiveTab('practice');
      }
    } catch (_) {}

    let mounted = true;
    fetchPortalResources('all').then((res) => {
      if (!mounted) return;
      setResources({ materials: res.materials, mockTests: res.mockTests });
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Countdown timer for active mock
  useEffect(() => {
    if (!runningMock || mockFinished) return;
    if (secondsLeft <= 0) {
      finishMockExam();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runningMock, mockFinished, secondsLeft]);

  const customSubjectObj = useMemo(
    () => publishedSubjects.find((s) => s.name === customSubject) || null,
    [publishedSubjects, customSubject]
  );

  const customSubSubjectOptions = useMemo(() => {
    if (customSubjectObj?.topics?.length) {
      return customSubjectObj.topics.map((t) => (typeof t === 'string' ? t : t.name));
    }
    const set = new Set();
    publishedSubjects.forEach((s) => {
      (s.topics || []).forEach((t) => set.add(typeof t === 'string' ? t : t.name));
    });
    return Array.from(set);
  }, [customSubjectObj, publishedSubjects]);

  const selectedSubjectObj = useMemo(
    () => publishedSubjects.find((s) => s.name === subjectFilter) || null,
    [publishedSubjects, subjectFilter]
  );

  const topicsForSelected = useMemo(() => {
    if (selectedSubjectObj?.topics?.length) return selectedSubjectObj.topics;
    const set = new Set();
    publishedSubjects.forEach((s) => {
      (s.topics || []).forEach((t) => set.add(typeof t === 'string' ? t : t.name));
    });
    return Array.from(set);
  }, [selectedSubjectObj, publishedSubjects]);

  const filteredQuestions = useMemo(() => {
    return filterQuestionsByTrack({
      questions: allQuestions,
      trackMode: practiceTrack,
      subject: subjectFilter,
      subSubject: topicFilter,
      stateName: stateFilter,
      examName: examFilter,
      search: searchQuery,
    });
  }, [allQuestions, practiceTrack, subjectFilter, topicFilter, stateFilter, examFilter, searchQuery]);

  const practiceFilterSig = `${practiceTrack}::${subjectFilter}::${topicFilter}::${stateFilter}::${examFilter}::${searchQuery}`;
  const practiceIdsKey = useMemo(() => filteredQuestions.map((q) => q.id).join('|'), [filteredQuestions]);
  const lastPracticeSigRef = useRef('');

  useEffect(() => {
    const sigChanged = lastPracticeSigRef.current !== practiceFilterSig;
    if (!sigChanged && cycleAttempts.length > 0) {
      return;
    }
    lastPracticeSigRef.current = practiceFilterSig;
    setPracticeCycle(1);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, 1));
    setCycleDone(false);
    setCycleAttempts([]);
    setPracticeAnswersMap({});
    setCurrentIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceFilterSig, practiceIdsKey]);

  useEffect(() => {
    if (activeTab !== 'practice' || cycleAttempts.length === 0) return;
    const raf = requestAnimationFrame(() => {
      if (cycleDone) {
        practiceDoneCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        practiceActiveCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab, currentIdx, cycleDone, cycleAttempts.length]);

  const activeCycleList = cycleQuestions.length > 0 ? cycleQuestions : filteredQuestions;
  const visiblePracticeList = activeCycleList.slice(0, cycleDone ? activeCycleList.length : currentIdx + 1);
  const cycleProgressPercent = computeCycleProgressPercent(cycleAttempts.length, activeCycleList.length);
  const cycleCorrectCount = cycleAttempts.filter((a) => a.isCorrect).length;
  const cycleWrongCount = Math.max(0, cycleAttempts.length - cycleCorrectCount);

  function startNextPracticeCycle() {
    const next = practiceCycle + 1;
    setPracticeCycle(next);
    setCycleQuestions(buildCycleQuestionList(filteredQuestions, next));
    setCycleDone(false);
    setCycleAttempts([]);
    setPracticeAnswersMap({});
    setCurrentIdx(0);
  }

  function formatTimer(totalSecs) {
    const mins = Math.floor(Math.max(0, totalSecs) / 60);
    const secs = Math.max(0, totalSecs) % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function handleSelectAnswer(qIndex, qObj, optIndex) {
    if (!qObj || practiceAnswersMap[qIndex] || cycleDone) return;
    const res = answerQuestion(qObj, optIndex, { cycle: practiceCycle });
    setPracticeAnswersMap((prev) => ({
      ...prev,
      [qIndex]: {
        optIndex,
        isCorrect: res.isCorrect,
        earnedPoints: res.earnedPoints,
      },
    }));
    setCycleAttempts((prev) => [...prev, { questionId: qObj.id, isCorrect: res.isCorrect }]);

    const total = activeCycleList.length;
    if (qIndex + 1 >= total) {
      setCycleDone(true);
    } else if (qIndex + 1 > currentIdx) {
      setCurrentIdx(qIndex + 1);
    }
  }

  function startMock(mockObj) {
    if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
    const mockQs = allQuestions.filter((q) => mockObj.questionIds?.includes(q.id));
    const list = mockQs.length > 0 ? mockQs : allQuestions.slice(0, 10);
    const totalSecs = (Number(mockObj.durationMinutes) || 10) * 60;
    setRunningMock({ ...mockObj, questions: list });
    setMockIdx(0);
    setMockAnswers({});
    setMarkedReview({});
    setSecondsLeft(totalSecs);
    setMockDurationSec(totalSecs);
    setMockFinished(false);
    setActiveTab('mocks');
  }

  function startCustomMock(e) {
    e.preventDefault();
    if (mockAutoRef.current) clearTimeout(mockAutoRef.current);

    let pool = filterQuestionsByTrack({
      questions: allQuestions,
      trackMode: mockTrackType,
      subject: customSubject,
      subSubject: customSubSubject,
      stateName: customState,
      examName: customExam,
    });

    if (pool.length === 0) {
      pool =
        mockTrackType === 'state'
          ? allQuestions.filter((q) => q.mainCategory === 'State Special GK' || q.stateTag)
          : allQuestions;
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(customCount, pool.length || 5));
    const finalQs = shuffled.length > 0 ? shuffled : allQuestions.slice(0, 5);
    const totalSecs = Number(customMinutes) * 60;

    const title =
      mockTrackType === 'subject'
        ? `${customSubject === 'All Subjects' ? 'All 19 Subjects' : customSubject}${customSubSubject !== 'All Sub-Subjects' ? ` › ${customSubSubject}` : ''} Mock`
        : mockTrackType === 'state'
        ? `${customState === 'All States & UTs' ? 'All 28 States & 8 UTs' : customState} State GK Mock`
        : `${customExam === 'All Indian Exams' ? 'All Indian Exams' : customExam} Mock`;

    setRunningMock({
      id: `custom-mock-${Date.now()}`,
      title,
      subject: mockTrackType === 'state' ? customState : mockTrackType === 'exam' ? customExam : customSubject,
      mockType: mockTrackType === 'subject' ? 'Subject Wise' : mockTrackType === 'state' ? 'State Wise' : 'Exam Wise',
      durationMinutes: customMinutes,
      yearLabel: mockTrackType === 'subject' ? 'Subject Wise' : mockTrackType === 'state' ? 'State Wise' : 'Exam Wise',
      questions: finalQs,
    });
    setMockIdx(0);
    setMockAnswers({});
    setMarkedReview({});
    setSecondsLeft(totalSecs);
    setMockDurationSec(totalSecs);
    setMockFinished(false);
  }

  function handleSelectMockAnswer(optIdx) {
    if (!runningMock || mockFinished) return;
    setMockAnswers((prev) => ({ ...prev, [mockIdx]: optIdx }));

    if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
    if (mockIdx + 1 < runningMock.questions.length) {
      mockAutoRef.current = setTimeout(() => {
        setMockIdx((i) => Math.min(runningMock.questions.length - 1, i + 1));
      }, 320);
    }
  }

  function finishMockExam() {
    if (!runningMock || mockFinished) return;
    if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
    const total = runningMock.questions.length;
    const correctCount = runningMock.questions.filter((q, idx) => mockAnswers[idx] === q.correctIndex).length;
    const answeredCount = Object.keys(mockAnswers).length;
    completeSprint(correctCount, answeredCount || total);
    setMockFinished(true);
  }

  function selectSubjectAndPractice(subjName, topicName = 'All Sub-Subjects') {
    setPracticeTrack('subject');
    setSubjectFilter(subjName);
    setTopicFilter(topicName);
    setActiveTab('practice');
  }

  const mockAccentColors = ['#2563eb', '#059669', '#d97706', '#7c3aed'];

  return (
    <div style={{ paddingBottom: 64 }}>
      {/* Hero Banner + Live Progress Card */}
      <section className="hero-band" style={{ padding: '34px 0 28px' }}>
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Timer size={14} />
              <span>SUBJECT • STATE • EXAM SIMULATOR</span>
            </div>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.35rem)' }}>
              Mock Tests &amp; <span>Practice Arena</span>
            </h1>
            <p className="hero-sub" style={{ marginBottom: 18 }}>
              Take Subject-Wise ({publishedSubjects.length} subjects), State-Wise (28 States &amp; 8 UTs), or Exam-Wise (Indian Exams) tests with instant auto-advance.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => setActiveTab('mocks')}>
                <Clock size={15} /> Mock Tests
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('practice')}>
                <Zap size={15} /> Practice
              </button>
              <Link href="/account/" className="btn btn-gold">
                {accessContext.authenticated ? accessContext.student?.name || 'Account' : 'Sign In'}
              </Link>
            </div>
          </div>

          <div className="xp-card">
            <div className="xp-top">
              <div>
                <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase' }}>
                  Exam Readiness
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
                  padding: '5px 12px',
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
                <div className="xp-stat-val">🔥 {streak}</div>
                <div className="xp-stat-lbl">Streak</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: 26 }}>
        {/* Tab Switcher */}
        <div className="mode-tabs" role="tablist">
          {[
            { id: 'mocks', label: `Mock Tests (${resources.mockTests.length})`, icon: Clock },
            { id: 'practice', label: `Practice (Cycle ${practiceCycle})`, icon: Zap },
            { id: 'subjects', label: `Subjects (${publishedSubjects.length})`, icon: BookOpen },
            { id: 'materials', label: `Study Notes (${resources.materials.length})`, icon: Newspaper },
            { id: 'progress', label: `Saved (${bookmarkedIds.length})`, icon: Target },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`mode-btn ${activeTab === tab.id ? 'active' : ''}`}
              >
                <Icon size={15} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: MOCK TESTS (3 TYPES: SUBJECT WISE, STATE WISE, EXAM WISE) */}
        {activeTab === 'mocks' && (
          <>
            {!runningMock ? (
              <div style={{ display: 'grid', gap: 24 }}>
                {/* 3-Type Custom Mock Builder */}
                <div
                  className="quiz-card"
                  style={{
                    background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.06), rgba(245, 158, 11, 0.05))',
                    borderColor: 'rgba(37, 99, 235, 0.3)',
                  }}
                >
                  <div style={{ marginBottom: 14 }}>
                    <span className="q-pill subj" style={{ marginBottom: 6, display: 'inline-block' }}>
                      <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> 3 MOCK TEST MODES
                    </span>
                    <h2 style={{ fontSize: '1.25rem', color: 'var(--text-strong)', margin: '4px 0 0' }}>
                      Build Subject-Wise, State-Wise, or Exam-Wise Mock
                    </h2>
                  </div>

                  {/* 3-Type Switcher */}
                  <div className="mode-tabs" style={{ marginBottom: 16 }}>
                    <button
                      type="button"
                      className={`mode-btn ${mockTrackType === 'subject' ? 'active' : ''}`}
                      onClick={() => setMockTrackType('subject')}
                    >
                      <BookOpen size={15} /> Subject Wise ({publishedSubjects.length})
                    </button>
                    <button
                      type="button"
                      className={`mode-btn ${mockTrackType === 'state' ? 'active' : ''}`}
                      onClick={() => setMockTrackType('state')}
                    >
                      <MapPin size={15} /> State Wise (28+8 UTs)
                    </button>
                    <button
                      type="button"
                      className={`mode-btn ${mockTrackType === 'exam' ? 'active' : ''}`}
                      onClick={() => setMockTrackType('exam')}
                    >
                      <GraduationCap size={15} /> Exam Wise (India)
                    </button>
                  </div>

                  <form
                    onSubmit={startCustomMock}
                    style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, alignItems: 'end' }}
                  >
                    {mockTrackType === 'subject' && (
                      <>
                        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                          <span>Subject ({publishedSubjects.length})</span>
                          <select
                            className="filter-select"
                            value={customSubject}
                            onChange={(e) => {
                              setCustomSubject(e.target.value);
                              setCustomSubSubject('All Sub-Subjects');
                            }}
                          >
                            <option value="All Subjects">All {publishedSubjects.length} Subjects</option>
                            {publishedSubjects.map((s) => (
                              <option key={s.id} value={s.name}>{s.icon} {s.name}</option>
                            ))}
                          </select>
                        </label>
                        <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                          <span>Sub-Subject / Topic</span>
                          <select className="filter-select" value={customSubSubject} onChange={(e) => setCustomSubSubject(e.target.value)}>
                            <option value="All Sub-Subjects">All Sub-Subjects</option>
                            {customSubSubjectOptions.map((sc) => (
                              <option key={sc} value={sc}>{sc}</option>
                            ))}
                          </select>
                        </label>
                      </>
                    )}

                    {mockTrackType === 'state' && (
                      <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                        <span>Indian State / Union Territory (36)</span>
                        <select className="filter-select" value={customState} onChange={(e) => setCustomState(e.target.value)}>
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
                      </label>
                    )}

                    {mockTrackType === 'exam' && (
                      <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                        <span>Indian Exam</span>
                        <select className="filter-select" value={customExam} onChange={(e) => setCustomExam(e.target.value)}>
                          {INDIAN_EXAMS.map((ex) => (
                            <option key={ex.id} value={ex.label}>{ex.label}</option>
                          ))}
                        </select>
                      </label>
                    )}

                    <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                      <span>Questions</span>
                      <select className="filter-select" value={customCount} onChange={(e) => setCustomCount(Number(e.target.value))}>
                        <option value={5}>5 Questions</option>
                        <option value={10}>10 Questions</option>
                        <option value={15}>15 Questions</option>
                        <option value={20}>20 Questions</option>
                      </select>
                    </label>
                    <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                      <span>Duration</span>
                      <select className="filter-select" value={customMinutes} onChange={(e) => setCustomMinutes(Number(e.target.value))}>
                        <option value={5}>5 Minutes</option>
                        <option value={10}>10 Minutes</option>
                        <option value={15}>15 Minutes</option>
                        <option value={20}>20 Minutes</option>
                      </select>
                    </label>
                    <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
                      <Zap size={16} /> Build Mock
                    </button>
                  </form>
                </div>

                {/* Curated Mock Test Series Grid */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <h2 style={{ fontSize: '1.3rem', color: 'var(--text-strong)' }}>
                      Featured Mock Tests ({resources.mockTests.length})
                    </h2>
                    <span className="pill">Auto-Next CBT Mode</span>
                  </div>

                  <div className="mock-grid">
                    {resources.mockTests.map((m, idx) => {
                      const accent = mockAccentColors[idx % mockAccentColors.length];
                      const qCount = Math.max(m.questionIds?.length || 0, 10);
                      return (
                        <div key={m.id} className="mock-card" style={{ borderTop: `4px solid ${accent}` }}>
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                              <span className="q-pill subj">{m.mockType || m.yearLabel || 'Mock Test'}</span>
                              <span className="pill">
                                <Clock size={12} /> {m.durationMinutes} min
                              </span>
                            </div>
                            <h3 style={{ fontSize: '1.14rem', color: 'var(--text-strong)', marginBottom: 8 }}>
                              {m.title}
                            </h3>
                            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 12 }}>
                              Coverage: <strong style={{ color: 'var(--text-body)' }}>{m.subject}</strong>
                            </p>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <span className="q-pill exam">{qCount} MCQs</span>
                              <span className="q-pill diff">+10 pts / correct</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ width: '100%', background: accent }}
                            onClick={() => startMock(m)}
                          >
                            <Zap size={15} /> Start Mock
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : mockFinished ? (
              /* SCORE CARD & QUESTION-BY-QUESTION REVIEW */
              (() => {
                const qs = runningMock.questions;
                const total = qs.length;
                const correctCount = qs.filter((q, idx) => mockAnswers[idx] === q.correctIndex).length;
                const answeredCount = Object.keys(mockAnswers).length;
                const wrongCount = Math.max(0, answeredCount - correctCount);
                const skippedCount = Math.max(0, total - answeredCount);
                const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
                const timeSpentSec = Math.max(0, mockDurationSec - secondsLeft);
                const earnedXp = correctCount * 10 + (correctCount >= 3 ? 20 : 0);

                return (
                  <div style={{ display: 'grid', gap: 20 }}>
                    <div
                      className="quiz-card"
                      style={{
                        background: 'linear-gradient(135deg, #071526 0%, #0f2744 65%, #1e3a8a 100%)',
                        color: '#ffffff',
                        border: '1.5px solid rgba(245, 158, 11, 0.45)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            MOCK TEST REPORT
                          </div>
                          <h2 style={{ fontSize: '1.6rem', color: '#ffffff', margin: '4px 0 6px' }}>
                            {runningMock.title}
                          </h2>
                          <p style={{ color: '#cbd5e1', fontSize: '0.92rem', margin: 0 }}>
                            {pct >= 70 ? 'Outstanding performance! Keep climbing ranks.' : 'Good effort! Review detailed explanations below.'}
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-gold" onClick={() => startMock(runningMock)}>
                            <RotateCcw size={15} /> Retake
                          </button>
                          <button type="button" className="btn btn-secondary" onClick={() => setRunningMock(null)}>
                            All Mocks
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: 12,
                          marginTop: 20,
                          paddingTop: 18,
                          borderTop: '1px solid rgba(255,255,255,0.14)',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>SCORE</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>{correctCount} / {total}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>ACCURACY</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#fbbf24' }}>{pct}%</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>CORRECT / WRONG</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#6ee7b7' }}>
                            {correctCount} <span style={{ color: '#fca5a5', fontSize: '1.1rem' }}>/ {wrongCount}</span>
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>SKIPPED</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#cbd5e1' }}>{skippedCount}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>TIME TAKEN</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>{formatTimer(timeSpentSec)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700 }}>XP EARNED</div>
                          <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#fbbf24' }}>+{earnedXp}</div>
                        </div>
                      </div>
                    </div>

                    {practiceTrack === 'state' && (
              <div className="category-ribbon" role="region" aria-label="Featured States & UTs Filter">
                {['All States & UTs', 'Odisha', 'Uttar Pradesh', 'Bihar', 'Rajasthan', 'Maharashtra', 'Tamil Nadu', 'Karnataka', 'Gujarat', 'West Bengal', 'Delhi (NCT)', 'Jammu and Kashmir'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`cat-chip ${stateFilter === st ? 'active' : ''}`}
                    onClick={() => setStateFilter(st)}
                  >
                    {st === 'All States & UTs' ? 'All 36 States & UTs' : st}
                  </button>
                ))}
              </div>
            )}

            {practiceTrack === 'exam' && (
              <div className="category-ribbon" role="region" aria-label="Indian Exams Filter">
                {INDIAN_EXAMS.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    className={`cat-chip ${examFilter === ex.label ? 'active' : ''}`}
                    onClick={() => setExamFilter(ex.label)}
                  >
                    {ex.shortName || ex.label}
                  </button>
                ))}
              </div>
            )}

            <div className="quiz-card">
                      <h3 style={{ fontSize: '1.2rem', color: 'var(--text-strong)', marginBottom: 16 }}>
                        Solution &amp; Answer Key Review
                      </h3>
                      <div style={{ display: 'grid', gap: 14 }}>
                        {qs.map((q, idx) => {
                          const picked = mockAnswers[idx];
                          const isRight = picked === q.correctIndex;
                          const isSkipped = picked === undefined;
                          return (
                            <div
                              key={q.id || idx}
                              style={{
                                padding: 16,
                                borderRadius: 14,
                                border: `1.5px solid ${isSkipped ? 'var(--border)' : isRight ? '#10b981' : '#ef4444'}`,
                                background: isSkipped ? 'var(--surface-soft)' : isRight ? 'var(--green-soft)' : 'var(--red-soft)',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 800, fontSize: '0.82rem', color: isSkipped ? 'var(--muted)' : isRight ? '#059669' : '#dc2626', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                  {isSkipped ? 'Skipped' : isRight ? <><CheckCircle2 size={14} /> Correct</> : <><XCircle size={14} /> Incorrect</>}
                                </span>
                                <span className="q-pill subj">{q.mainCategory || q.subject}</span>
                              </div>
                              <div style={{ fontWeight: 700, color: 'var(--text-strong)', marginBottom: 8 }}>
                                Q{idx + 1}. {q.question}
                              </div>
                              <div style={{ fontSize: '0.88rem', color: 'var(--text-body)', marginBottom: 4 }}>
                                {!isSkipped && (
                                  <span style={{ marginRight: 14 }}>
                                    Your Answer: <strong>{['A', 'B', 'C', 'D'][picked]}. {q.options?.[picked]}</strong>
                                  </span>
                                )}
                                <span style={{ color: '#059669', fontWeight: 700 }}>
                                  Correct: {['A', 'B', 'C', 'D'][q.correctIndex]}. {q.options?.[q.correctIndex]}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>{q.explanation}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* LIVE CBT MOCK EXAM RUNNER (NO NEXT BUTTON — AUTO-ADVANCES ON SOLVE) */
              <div style={{ display: 'grid', gap: 18 }}>
                <div
                  className="quiz-card"
                  style={{
                    padding: '14px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--blue-accent)', textTransform: 'uppercase' }}>
                      {runningMock.mockType || 'LIVE MOCK EXAM'}
                    </div>
                    <strong style={{ fontSize: '1.08rem', color: 'var(--text-strong)' }}>{runningMock.title}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span
                      className="hud-pill"
                      style={{
                        background: secondsLeft <= 60 ? '#fef2f2' : '#eff6ff',
                        color: secondsLeft <= 60 ? '#dc2626' : '#1d4ed8',
                        border: `1.5px solid ${secondsLeft <= 60 ? '#fca5a5' : '#93c5fd'}`,
                        fontSize: '0.94rem',
                      }}
                    >
                      <Timer size={15} /> {formatTimer(secondsLeft)}
                    </span>
                    <button type="button" className="btn btn-gold" style={{ padding: '8px 16px' }} onClick={finishMockExam}>
                      Submit Mock
                    </button>
                  </div>
                </div>

                <div className="exam-shell">
                  {practiceTrack === 'state' && (
              <div className="category-ribbon" role="region" aria-label="Featured States & UTs Filter">
                {['All States & UTs', 'Odisha', 'Uttar Pradesh', 'Bihar', 'Rajasthan', 'Maharashtra', 'Tamil Nadu', 'Karnataka', 'Gujarat', 'West Bengal', 'Delhi (NCT)', 'Jammu and Kashmir'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`cat-chip ${stateFilter === st ? 'active' : ''}`}
                    onClick={() => setStateFilter(st)}
                  >
                    {st === 'All States & UTs' ? 'All 36 States & UTs' : st}
                  </button>
                ))}
              </div>
            )}

            {practiceTrack === 'exam' && (
              <div className="category-ribbon" role="region" aria-label="Indian Exams Filter">
                {INDIAN_EXAMS.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    className={`cat-chip ${examFilter === ex.label ? 'active' : ''}`}
                    onClick={() => setExamFilter(ex.label)}
                  >
                    {ex.shortName || ex.label}
                  </button>
                ))}
              </div>
            )}

            <div className="quiz-card">
                    <div className="q-progress-track">
                      <div
                        className="q-progress-fill"
                        style={{ width: `${Math.round(((mockIdx + 1) / runningMock.questions.length) * 100)}%` }}
                      />
                    </div>
                    <div className="quiz-meta">
                      <div className="quiz-badges">
                        <span className="q-pill subj">
                          {runningMock.questions[mockIdx]?.mainCategory || runningMock.subject}
                        </span>
                        <span className="q-pill exam">
                          Q {mockIdx + 1} / {runningMock.questions.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{
                          padding: '6px 12px',
                          fontSize: '0.8rem',
                          borderColor: markedReview[mockIdx] ? '#f59e0b' : undefined,
                          color: markedReview[mockIdx] ? '#d97706' : undefined,
                        }}
                        onClick={() => setMarkedReview((prev) => ({ ...prev, [mockIdx]: !prev[mockIdx] }))}
                      >
                        <Flag size={13} /> {markedReview[mockIdx] ? 'Marked' : 'Mark Review'}
                      </button>
                    </div>

                    <div className="q-text">{runningMock.questions[mockIdx]?.question}</div>

                    <div className="options-grid">
                      {(runningMock.questions[mockIdx]?.options || []).map((opt, idx) => {
                        const isPicked = mockAnswers[mockIdx] === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            className={`opt-btn ${isPicked ? 'selected' : ''}`}
                            onClick={() => handleSelectMockAnswer(idx)}
                          >
                            <span className="opt-key">{['A', 'B', 'C', 'D'][idx]}</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="quiz-footer">
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={mockIdx <= 0}
                          onClick={() => {
                            if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
                            setMockIdx((i) => Math.max(0, i - 1));
                          }}
                        >
                          <ArrowLeft size={15} /> Previous
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() =>
                            setMockAnswers((prev) => {
                              const copy = { ...prev };
                              delete copy[mockIdx];
                              return copy;
                            })
                          }
                        >
                          Clear
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setRunningMock(null)}>
                          Exit
                        </button>
                        <button type="button" className="btn btn-gold" onClick={finishMockExam}>
                          Submit Mock
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Question Palette */}
                  <div className="quiz-card" style={{ padding: 20 }}>
                    <h3 style={{ fontSize: '1rem', color: 'var(--text-strong)', marginBottom: 10 }}>
                      Question Palette
                    </h3>
                    <div className="palette-grid" style={{ marginBottom: 14 }}>
                      {runningMock.questions.map((_, i) => {
                        const isAns = mockAnswers[i] !== undefined;
                        const isMarked = Boolean(markedReview[i]);
                        const cls = `palette-btn ${isMarked ? 'marked' : isAns ? 'answered' : ''} ${mockIdx === i ? 'current' : ''}`;
                        return (
                          <button
                            key={i}
                            type="button"
                            className={cls}
                            onClick={() => {
                              if (mockAutoRef.current) clearTimeout(mockAutoRef.current);
                              setMockIdx(i);
                            }}
                          >
                            {i + 1}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: 'grid', gap: 6, fontSize: '0.78rem', color: 'var(--muted)', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                      <div>🟢 Answered: <strong>{Object.keys(mockAnswers).length}</strong></div>
                      <div>🟠 Marked: <strong>{Object.values(markedReview).filter(Boolean).length}</strong></div>
                      <div>⚪ Remaining: <strong>{runningMock.questions.length - Object.keys(mockAnswers).length}</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: PRACTICE MODE (3 TRACKS + AUTO-NEXT AFTER SOLVING, NO NEXT BUTTON) */}
        {activeTab === 'practice' && (
          <div style={{ display: 'grid', gap: 18 }}>
            {/* 3-Type Practice Switcher */}
            <div className="mode-tabs" role="tablist" aria-label="Practice Mode Type">
              <button
                type="button"
                className={`mode-btn ${practiceTrack === 'subject' ? 'active' : ''}`}
                onClick={() => setPracticeTrack('subject')}
              >
                <BookOpen size={15} /> Subject Wise ({publishedSubjects.length})
              </button>
              <button
                type="button"
                className={`mode-btn ${practiceTrack === 'state' ? 'active' : ''}`}
                onClick={() => setPracticeTrack('state')}
              >
                <MapPin size={15} /> State Wise (28+8 UTs)
              </button>
              <button
                type="button"
                className={`mode-btn ${practiceTrack === 'exam' ? 'active' : ''}`}
                onClick={() => setPracticeTrack('exam')}
              >
                <GraduationCap size={15} /> Exam Wise (India)
              </button>
            </div>

            {practiceTrack === 'subject' && (
              <div className="category-ribbon" role="region" aria-label="Subjects Filter">
                <button
                  type="button"
                  className={`cat-chip ${subjectFilter === 'All Subjects' ? 'active' : ''}`}
                  onClick={() => selectSubjectAndPractice('All Subjects')}
                >
                  All Subjects
                </button>
                {publishedSubjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`cat-chip ${subjectFilter === s.name ? 'active' : ''}`}
                    onClick={() => selectSubjectAndPractice(s.name)}
                  >
                    {s.icon} {s.name}
                  </button>
                ))}
              </div>
            )}

            {practiceTrack === 'state' && (
              <div className="category-ribbon" role="region" aria-label="Featured States & UTs Filter">
                {['All States & UTs', 'Odisha', 'Uttar Pradesh', 'Bihar', 'Rajasthan', 'Maharashtra', 'Tamil Nadu', 'Karnataka', 'Gujarat', 'West Bengal', 'Delhi (NCT)', 'Jammu and Kashmir'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`cat-chip ${stateFilter === st ? 'active' : ''}`}
                    onClick={() => setStateFilter(st)}
                  >
                    {st === 'All States & UTs' ? 'All 36 States & UTs' : st}
                  </button>
                ))}
              </div>
            )}

            {practiceTrack === 'exam' && (
              <div className="category-ribbon" role="region" aria-label="Indian Exams Filter">
                {INDIAN_EXAMS.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    className={`cat-chip ${examFilter === ex.label ? 'active' : ''}`}
                    onClick={() => setExamFilter(ex.label)}
                  >
                    {ex.shortName || ex.label}
                  </button>
                ))}
              </div>
            )}

            <div className="quiz-card">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 16 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: 12, top: 13, color: '#64748b' }} />
                  <input
                    className="filter-input"
                    style={{ paddingLeft: 34 }}
                    placeholder="Search MCQs, states, exams..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {practiceTrack === 'subject' && (
                  <>
                    <select
                      className="filter-select"
                      value={subjectFilter}
                      onChange={(e) => {
                        setSubjectFilter(e.target.value);
                        setTopicFilter('All Sub-Subjects');
                      }}
                    >
                      <option value="All Subjects">All {publishedSubjects.length} Subjects</option>
                      {publishedSubjects.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                    <select className="filter-select" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)}>
                      <option value="All Sub-Subjects">All Sub-Subjects</option>
                      {topicsForSelected.map((t) => {
                        const name = typeof t === 'string' ? t : t.name;
                        return <option key={name} value={name}>{name}</option>;
                      })}
                    </select>
                  </>
                )}

                {practiceTrack === 'state' && (
                  <select className="filter-select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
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

                {practiceTrack === 'exam' && (
                  <select className="filter-select" value={examFilter} onChange={(e) => setExamFilter(e.target.value)}>
                    {INDIAN_EXAMS.map((ex) => (
                      <option key={ex.id} value={ex.label}>{ex.label}</option>
                    ))}
                  </select>
                )}
              </div>

              {practiceTrack === 'subject' && selectedSubjectObj && topicsForSelected.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
                  {topicsForSelected.map((t) => {
                    const tName = typeof t === 'string' ? t : t.name;
                    const isActive = topicFilter === tName;
                    return (
                      <button
                        key={tName}
                        type="button"
                        onClick={() => setTopicFilter(isActive ? 'All Sub-Subjects' : tName)}
                        className={`cat-chip ${isActive ? 'active' : ''}`}
                      >
                        {tName}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeCycleList.length === 0 ? (
                <p style={{ color: 'var(--muted)' }}>No MCQs match this filter. Try another subject, state, or exam.</p>
              ) : (
                <div style={{ display: 'grid', gap: 18 }}>
                  {visiblePracticeList.map((qItem, qIdx) => {
                    const ans = practiceAnswersMap[qIdx];
                    const isCurrent = !cycleDone && qIdx === currentIdx;
                    return (
                      <div
                        key={`${qItem.id}-${qIdx}`}
                        ref={isCurrent ? practiceActiveCardRef : undefined}
                        style={{
                          paddingBottom: 16,
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        {isCurrent && (
                          <div className="q-progress-track" aria-hidden="true">
                            <div className="q-progress-fill" style={{ width: `${cycleProgressPercent}%` }} />
                          </div>
                        )}
                        <div className="quiz-meta">
                          <div className="quiz-badges">
                            <span className="q-pill subj">{qItem.mainCategory} › {qItem.subCategory}</span>
                            {qItem.stateTag && <span className="q-pill exam">{qItem.stateTag}</span>}
                            {qItem.exam && <span className="q-pill diff">{qItem.exam}</span>}
                            <span className="q-pill exam">Cycle {practiceCycle} • Q {qIdx + 1}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(qItem.id)}
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                          >
                            <Bookmark size={14} fill={bookmarkedIds.includes(qItem.id) ? '#f59e0b' : 'none'} />
                            {bookmarkedIds.includes(qItem.id) ? 'Saved' : 'Save'}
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
                                onClick={() => handleSelectAnswer(qIdx, qItem, optIdx)}
                              >
                                <span className="opt-key">{['A', 'B', 'C', 'D'][optIdx]}</span>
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
                            }}
                          >
                            <div style={{ fontWeight: 800, marginBottom: 4 }}>
                              {ans.isCorrect
                                ? `Correct! +${ans.earnedPoints || DIFFICULTY_POINTS[qItem.difficulty] || 10} XP`
                                : `Incorrect — Answer: ${['A', 'B', 'C', 'D'][qItem.correctIndex]}.`}
                            </div>
                            <div>{qItem.explanation}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {cycleDone && (
                    <div ref={practiceDoneCardRef} style={{ textAlign: 'center', padding: '24px 16px' }}>
                      <div style={{ fontSize: '2.2rem', marginBottom: 8 }}>🎉</div>
                      <h3 style={{ color: 'var(--text-strong)', margin: '0 0 8px', fontSize: '1.45rem' }}>
                        Practice Completed!
                      </h3>
                      <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
                        Cycle {practiceCycle} complete ({cycleAttempts.length} attempted • {cycleCorrectCount} correct • {cycleWrongCount} wrong • {formatAccuracyPercent(cycleCorrectCount, cycleAttempts.length)}% accuracy).
                      </p>
                      <button type="button" className="btn btn-primary" onClick={startNextPracticeCycle}>
                        <RotateCcw size={15} /> Practice Again (Cycle {practiceCycle + 1})
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SUBJECTS DIRECTORY */}
        {activeTab === 'subjects' && (
          <div className="mock-grid">
            {publishedSubjects.map((subj) => {
              return (
                <div key={subj.id} className="mock-card">
                  <div>
                    <div style={{ fontSize: '1.55rem', marginBottom: 8 }}>{subj.icon}</div>
                    <h3 style={{ margin: '0 0 6px', color: 'var(--text-strong)' }}>{subj.name}</h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--muted)', margin: '0 0 12px' }}>
                      {subj.description}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(subj.topics || []).slice(0, 4).map((t) => {
                        const tName = typeof t === 'string' ? t : t.name;
                        return <span key={tName} className="pill">{tName}</span>;
                      })}
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={() => selectSubjectAndPractice(subj.name)}>
                    <Zap size={14} /> Practice Subject
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: STUDY NOTES */}
        {activeTab === 'materials' && (
          <div className="mock-grid">
            {resources.materials.map((m) => (
              <div key={m.id} className="mock-card">
                <div>
                  <div style={{ marginBottom: 10 }}>
                    <span className="q-pill subj">{m.subject}</span>
                  </div>
                  <h3 style={{ margin: '0 0 8px', color: 'var(--text-strong)' }}>{m.title}</h3>
                  <p style={{ margin: 0, color: 'var(--text-body)', lineHeight: 1.6, fontSize: '0.9rem' }}>{m.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: SAVED & PROGRESS */}
        {activeTab === 'progress' && (
          <div className="quiz-card">
            <h2 style={{ margin: '0 0 16px', color: 'var(--text-strong)' }}>Saved MCQs &amp; Performance</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 22 }}>
              <div className="quiz-card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Attempted</div>
                <strong style={{ fontSize: '1.4rem' }}>{studentStats.attempted}</strong>
              </div>
              <div className="quiz-card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Correct</div>
                <strong style={{ fontSize: '1.4rem', color: '#10b981' }}>{studentStats.correct}</strong>
              </div>
              <div className="quiz-card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Wrong</div>
                <strong style={{ fontSize: '1.4rem', color: '#ef4444' }}>{studentStats.wrong}</strong>
              </div>
              <div className="quiz-card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Accuracy</div>
                <strong style={{ fontSize: '1.4rem' }}>{studentStats.accuracy}%</strong>
              </div>
              <div className="quiz-card" style={{ padding: 14 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>Saved</div>
                <strong style={{ fontSize: '1.4rem' }}>{bookmarkedIds.length}</strong>
              </div>
            </div>
            {allQuestions.filter((q) => bookmarkedIds.includes(q.id)).length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No saved questions yet. Click &ldquo;Save&rdquo; while practising.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {allQuestions
                  .filter((q) => bookmarkedIds.includes(q.id))
                  .map((q) => (
                    <div key={q.id} className="quiz-card" style={{ padding: 16 }}>
                      <strong style={{ color: 'var(--text-strong)' }}>{q.question}</strong>
                      <div style={{ fontSize: '0.88rem', color: '#059669', marginTop: 6 }}>
                        Answer: {q.options?.[q.correctIndex]} — {q.explanation}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
