'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Flag,
  GraduationCap,
  MapPin,
  RotateCcw,
  Sparkles,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  filterQuestionsByTrack,
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { fetchPortalResources } from '@/lib/portalStore';

export default function PracticeHubPage() {
  const {
    allQuestions,
    publishedSubjects,
    points,
    studentStats,
    streak,
    levelInfo,
    completeSprint,
  } = useQuiz();

  const [mockTests, setMockTests] = useState([]);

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
        if (st) setCustomState(st);
      } else if (track === 'exam' || ex) {
        setMockTrackType('exam');
        if (ex) {
          const matched = INDIAN_EXAMS.find((e) => e.id === ex || e.label === ex);
          setCustomExam(matched ? matched.label : ex);
        }
      } else if (sub) {
        setMockTrackType('subject');
        setCustomSubject(sub);
      }
    } catch (_) {}

    let mounted = true;
    fetchPortalResources('all').then((res) => {
      if (!mounted) return;
      setMockTests(res.mockTests || []);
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

  function formatTimer(totalSecs) {
    const mins = Math.floor(Math.max(0, totalSecs) / 60);
    const secs = Math.max(0, totalSecs) % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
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
        ? `${customSubject === 'All Subjects' ? 'All Subjects' : customSubject}${customSubSubject !== 'All Sub-Subjects' ? ` › ${customSubSubject}` : ''} Mock`
        : mockTrackType === 'state'
        ? `${customState === 'All States & UTs' ? 'All States & UTs' : customState} State GK Mock`
        : `${customExam === 'All Indian Exams' ? 'All Indian Exams' : customExam} Mock`;

    setRunningMock({
      id: `custom-mock-${Date.now()}`,
      title,
      subject: mockTrackType === 'state' ? customState : mockTrackType === 'exam' ? customExam : customSubject,
      mockType: mockTrackType === 'subject' ? 'Subject-wise' : mockTrackType === 'state' ? 'State-wise' : 'Exam-wise',
      durationMinutes: customMinutes,
      yearLabel: mockTrackType === 'subject' ? 'Subject-wise' : mockTrackType === 'state' ? 'State-wise' : 'Exam-wise',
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

  const mockAccentColors = ['#2563eb', '#059669', '#d97706', '#7c3aed'];

  return (
    <div style={{ paddingBottom: 64 }}>
      {/* Clean Student Mock Hero */}
      <section className="hero-band" style={{ padding: '28px 0 24px' }}>
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Timer size={14} />
              <span>TIMED CBT MOCK TESTS • SUBJECT • STATE • EXAM</span>
            </div>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.3rem)' }}>
              Timed Mock <span>Exam Simulator</span>
            </h1>
            <p className="hero-sub" style={{ marginBottom: 18 }}>
              Choose Subject, State, or Exam, set your questions and timer, and get an instant scorecard with full solutions when you submit.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/practice/" className="btn btn-secondary">
                <Zap size={15} /> Practice Without Timer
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

      <div className="container" style={{ marginTop: 24 }}>
        {!runningMock ? (
          <div style={{ display: 'grid', gap: 24 }}>
            {/* Clean 3-Type Custom Mock Builder */}
            <div
              className="quiz-card"
              style={{
                background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.05), rgba(245, 158, 11, 0.04))',
                borderColor: 'rgba(37, 99, 235, 0.26)',
              }}
            >
              <div style={{ marginBottom: 14 }}>
                <span className="q-pill subj" style={{ marginBottom: 6, display: 'inline-block' }}>
                  <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> CUSTOM MOCK BUILDER
                </span>
                <h2 style={{ fontSize: '1.22rem', color: 'var(--text-strong)', margin: '2px 0 0' }}>
                  Start a Subject, State, or Exam Mock Test
                </h2>
              </div>

              <div className="mode-tabs" style={{ marginBottom: 16 }}>
                <button
                  type="button"
                  className={`mode-btn ${mockTrackType === 'subject' ? 'active' : ''}`}
                  onClick={() => setMockTrackType('subject')}
                >
                  <BookOpen size={15} /> Subject-wise
                </button>
                <button
                  type="button"
                  className={`mode-btn ${mockTrackType === 'state' ? 'active' : ''}`}
                  onClick={() => setMockTrackType('state')}
                >
                  <MapPin size={15} /> State-wise
                </button>
                <button
                  type="button"
                  className={`mode-btn ${mockTrackType === 'exam' ? 'active' : ''}`}
                  onClick={() => setMockTrackType('exam')}
                >
                  <GraduationCap size={15} /> Exam-wise
                </button>
              </div>

              <form
                onSubmit={startCustomMock}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, alignItems: 'end' }}
              >
                {mockTrackType === 'subject' && (
                  <>
                    <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                      <span>Subject</span>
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
                      <span>Topic</span>
                      <select className="filter-select" value={customSubSubject} onChange={(e) => setCustomSubSubject(e.target.value)}>
                        <option value="All Sub-Subjects">All Topics</option>
                        {customSubSubjectOptions.map((sc) => (
                          <option key={sc} value={sc}>{sc}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {mockTrackType === 'state' && (
                  <label style={{ display: 'grid', gap: 5, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                    <span>Indian State / Union Territory</span>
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
                  <Zap size={16} /> Start Mock Test
                </button>
              </form>
            </div>

            {/* Ready-Made Mock Test Series */}
            <div>
              <h2 style={{ fontSize: '1.25rem', color: 'var(--text-strong)', marginBottom: 14 }}>
                Featured Mock Tests
              </h2>

              <div className="mock-grid">
                {mockTests.map((m, idx) => {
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
                        <h3 style={{ fontSize: '1.1rem', color: 'var(--text-strong)', marginBottom: 8 }}>
                          {m.title}
                        </h3>
                        <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: 10 }}>
                          {m.subject} • {qCount} Questions
                        </p>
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
                      <h2 style={{ fontSize: '1.55rem', color: '#ffffff', margin: '4px 0 6px' }}>
                        {runningMock.title}
                      </h2>
                      <p style={{ color: '#cbd5e1', fontSize: '0.9rem', margin: 0 }}>
                        {pct >= 70 ? 'Great score! Keep practising daily.' : 'Good attempt! Check the explanations below.'}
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
                      gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                      gap: 12,
                      marginTop: 20,
                      paddingTop: 18,
                      borderTop: '1px solid rgba(255,255,255,0.14)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>SCORE</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff' }}>{correctCount} / {total}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>ACCURACY</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fbbf24' }}>{pct}%</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>CORRECT / WRONG</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#6ee7b7' }}>
                        {correctCount} <span style={{ color: '#fca5a5', fontSize: '1.05rem' }}>/ {wrongCount}</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>SKIPPED</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#cbd5e1' }}>{skippedCount}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>TIME TAKEN</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#ffffff' }}>{formatTimer(timeSpentSec)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: '#93c5fd', fontWeight: 700 }}>XP EARNED</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fbbf24' }}>+{earnedXp}</div>
                    </div>
                  </div>
                </div>

                <div className="quiz-card">
                  <h3 style={{ fontSize: '1.18rem', color: 'var(--text-strong)', marginBottom: 16 }}>
                    Answer Key &amp; Explanations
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
                          {q.explanation && (
                            <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>{q.explanation}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          /* LIVE CBT MOCK EXAM RUNNER */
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
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="hud-pill points" style={{ fontSize: '0.96rem', padding: '7px 14px' }}>
                  <Timer size={16} /> {formatTimer(secondsLeft)}
                </span>
                <button type="button" className="btn btn-gold" onClick={finishMockExam}>
                  Submit Mock
                </button>
              </div>
            </div>

            <div className="exam-shell">
              <div className="quiz-card">
                <div className="q-progress-track" aria-hidden="true">
                  <div
                    className="q-progress-fill"
                    style={{ width: `${Math.round(((mockIdx + 1) / runningMock.questions.length) * 100)}%` }}
                  />
                </div>
                <div className="quiz-meta">
                  <div className="quiz-badges">
                    <span className="q-pill subj">
                      Q {mockIdx + 1} / {runningMock.questions.length}
                    </span>
                    {runningMock.questions[mockIdx]?.mainCategory && (
                      <span className="q-pill exam">{runningMock.questions[mockIdx].mainCategory}</span>
                    )}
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
      </div>
    </div>
  );
}
