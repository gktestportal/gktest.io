'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Crown,
  Lock,
  Newspaper,
  Search,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { CATEGORY_TREE, DIFFICULTY_POINTS, MAIN_CATEGORIES } from '@/data/questions';
import { PORTAL_DIFFICULTIES, PREMIUM_SUBJECT_CATEGORIES } from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import {
  consumeFreeUsageSlot,
  fetchPortalResources,
  fetchPortalSettings,
  getLocalFreeDailyStatus,
} from '@/lib/portalStore';
import { getVisitorId } from '@/lib/analyticsStore';

export default function FreePortalPage() {
  const {
    freeQuestions,
    accessContext,
    points,
    solvedIds,
    correctIds,
    streak,
    bookmarkedIds,
    levelInfo,
    answerQuestion,
    toggleBookmark,
  } = useQuiz();

  const [activeTab, setActiveTab] = useState('practice'); // 'practice' | 'mocks' | 'materials' | 'progress' | 'premium-preview'
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [topicFilter, setTopicFilter] = useState('All Topics');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [limitError, setLimitError] = useState('');

  const [dailySettings, setDailySettings] = useState({ freeDailyLimit: 15, freeMockTestsEnabled: true });
  const [dailyUsage, setDailyUsage] = useState({ count: 0, limit: 15, remaining: 15 });
  const [resources, setResources] = useState({ materials: [], mockTests: [] });

  // Basic Free Mock Test state
  const [runningMock, setRunningMock] = useState(null);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState({});
  const [mockFinished, setMockFinished] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchPortalSettings().then((s) => {
      if (!mounted) return;
      setDailySettings(s);
      setDailyUsage(getLocalFreeDailyStatus(s.freeDailyLimit || 15));
    });
    fetchPortalResources('free').then((res) => {
      if (!mounted) return;
      setResources({ materials: res.materials, mockTests: res.mockTests });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const topicsForSelected = useMemo(() => {
    if (subjectFilter === 'All Subjects') return [];
    return CATEGORY_TREE[subjectFilter] || [];
  }, [subjectFilter]);

  const filteredQuestions = useMemo(() => {
    return freeQuestions.filter((q) => {
      if (subjectFilter !== 'All Subjects' && q.mainCategory !== subjectFilter) return false;
      if (topicFilter !== 'All Topics' && q.subCategory !== topicFilter && q.subject !== topicFilter) return false;
      if (difficultyFilter !== 'All') {
        const d = q.difficulty || 'Simple';
        if (difficultyFilter === 'Easy' && d !== 'Easy' && d !== 'Simple') return false;
        else if (difficultyFilter === 'Moderate' && d !== 'Moderate' && d !== 'Medium') return false;
        else if (difficultyFilter === 'Difficult' && d !== 'Difficult' && d !== 'Hard') return false;
        else if (difficultyFilter === 'Advanced' && d !== 'Advanced' && d !== 'Very Difficult') return false;
      }
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase();
        const blob = `${q.question} ${q.mainCategory} ${q.subCategory} ${q.subject} ${q.explanation || ''}`.toLowerCase();
        if (!blob.includes(s)) return false;
      }
      return true;
    });
  }, [freeQuestions, subjectFilter, topicFilter, difficultyFilter, searchQuery]);

  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
  }, [subjectFilter, topicFilter, difficultyFilter, searchQuery]);

  const activeQ = filteredQuestions[currentIdx] || null;
  const accuracy = solvedIds.length > 0 ? Math.round((correctIds.length / solvedIds.length) * 100) : 0;

  async function handleSelectAnswer(optIndex) {
    if (!activeQ || selectedOpt !== null) return;
    setLimitError('');

    if (!accessContext.isPremium && !accessContext.isAdmin) {
      const slot = await consumeFreeUsageSlot(getVisitorId(), dailySettings.freeDailyLimit || 15);
      setDailyUsage({
        count: slot.count ?? dailyUsage.count + 1,
        limit: slot.limit ?? dailySettings.freeDailyLimit,
        remaining: slot.remaining ?? 0,
      });
      if (!slot.allowed) {
        setLimitError(slot.error || 'Daily Free practice limit reached. Upgrade to Premium for unlimited MCQs.');
        return;
      }
    }

    setSelectedOpt(optIndex);
    const res = answerQuestion(activeQ, optIndex);
    setFeedback(res);
  }

  function startFreeMock(mockObj) {
    const mockQs = freeQuestions.filter((q) => mockObj.questionIds.includes(q.id));
    const list = mockQs.length > 0 ? mockQs : freeQuestions.slice(0, 8);
    setRunningMock({ ...mockObj, questions: list });
    setMockIdx(0);
    setMockAnswers({});
    setMockFinished(false);
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      {/* Portal Header Banner */}
      <section className="hero-band" style={{ padding: '44px 0 36px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
            <div>
              <div className="hero-badge" style={{ marginBottom: 12 }}>
                <BookOpen size={14} />
                <span>GKTest Academy • Free Aspirant Portal</span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.5rem)', margin: '0 0 8px', color: '#ffffff' }}>
                Free Aspirant Learning Workspace
              </h1>
              <p style={{ margin: 0, color: '#cbd5e1', maxWidth: 680 }}>
                Essential exam preparation: curated Free MCQs, daily Current Affairs, basic Mock Tests, and standard explanations.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 14,
                  padding: '10px 16px',
                  color: '#fff',
                }}
              >
                <div style={{ fontSize: '0.72rem', color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase' }}>
                  Daily Free Allowance
                </div>
                <div style={{ fontWeight: 800, fontSize: '1rem' }}>
                  {accessContext.isPremium || accessContext.isAdmin
                    ? 'Unlimited (Premium Active)'
                    : `${dailyUsage.remaining} / ${dailyUsage.limit} MCQs left today`}
                </div>
              </div>

              <Link href="/portal/premium/" className="btn btn-primary" style={{ background: 'linear-gradient(135deg, #f59e0b, #ea580c)' }}>
                <Crown size={16} /> Unlock Premium Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: 28 }}>
        {/* Identical Portal Tab Bar */}
        <div className="card" style={{ padding: 14, marginBottom: 24, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { id: 'practice', label: `Free MCQ Practice (${freeQuestions.length})`, icon: Zap },
              { id: 'mocks', label: `Basic Mock Tests (${resources.mockTests.length})`, icon: Clock },
              { id: 'materials', label: `Free Study Notes (${resources.materials.length})`, icon: Newspaper },
              { id: 'progress', label: `My Progress & Bookmarks (${bookmarkedIds.length})`, icon: Target },
              { id: 'premium-preview', label: '7 Premium Subjects (Locked Preview)', icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={active ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ padding: '8px 14px', fontSize: '0.86rem' }}
                >
                  <Icon size={15} /> {tab.label}
                </button>
              );
            })}
          </div>
          <Link href="/account/" className="pill" style={{ fontWeight: 700 }}>
            {accessContext.authenticated ? `${accessContext.student?.name || 'Student'} • Free Tier` : 'Sign In / Register Free'}
          </Link>
        </div>

        {/* TAB 1: FREE MCQ PRACTICE */}
        {activeTab === 'practice' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }}>
            <div className="card" style={{ gridColumn: 'span 2', padding: 24 }}>
              {/* Search & Topic Filters */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 20 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 32 }}
                    placeholder="Search Free MCQs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="select"
                  value={subjectFilter}
                  onChange={(e) => {
                    setSubjectFilter(e.target.value);
                    setTopicFilter('All Topics');
                  }}
                >
                  <option value="All Subjects">All 12 Free Subjects</option>
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select className="select" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)}>
                  <option value="All Topics">All Topics</option>
                  {topicsForSelected.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <select className="select" value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)}>
                  <option value="All">All Difficulties</option>
                  {PORTAL_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              {limitError && (
                <div style={{ background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 12, padding: 14, marginBottom: 18, color: '#9a3412' }}>
                  <strong>{limitError}</strong>{' '}
                  <Link href="/account/" style={{ textDecoration: 'underline', fontWeight: 700, color: '#c2410c' }}>
                    Upgrade to Premium Aspirant
                  </Link>
                </div>
              )}

              {activeQ ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className="pill" style={{ background: '#ecfdf5', color: '#047857', fontWeight: 700 }}>
                        FREE ACCESS
                      </span>
                      <span className="pill">{activeQ.mainCategory}</span>
                      <span className="pill">{activeQ.subCategory}</span>
                      <span className="pill">{activeQ.difficulty}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(activeQ.id)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                    >
                      <Bookmark size={14} fill={bookmarkedIds.includes(activeQ.id) ? 'currentColor' : 'none'} />
                      {bookmarkedIds.includes(activeQ.id) ? 'Saved' : 'Save MCQ'}
                    </button>
                  </div>

                  <h3 style={{ fontSize: '1.16rem', margin: '0 0 18px', lineHeight: 1.5 }}>
                    Q{currentIdx + 1}. {activeQ.question}
                  </h3>

                  <div style={{ display: 'grid', gap: 10 }}>
                    {(activeQ.options || []).map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isCorrect = idx === activeQ.correctIndex;
                      let bg = 'var(--surface)';
                      let border = 'var(--border)';
                      if (selectedOpt !== null) {
                        if (isCorrect) {
                          bg = '#ecfdf5';
                          border = '#10b981';
                        } else if (isPicked) {
                          bg = '#fef2f2';
                          border = '#ef4444';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectAnswer(idx)}
                          disabled={selectedOpt !== null}
                          style={{
                            textAlign: 'left',
                            padding: '13px 16px',
                            borderRadius: 12,
                            border: `1.5px solid ${border}`,
                            background: bg,
                            cursor: selectedOpt !== null ? 'default' : 'pointer',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                          }}
                        >
                          <strong style={{ marginRight: 10 }}>{['A', 'B', 'C', 'D'][idx]}.</strong>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {feedback && (
                    <div
                      style={{
                        marginTop: 18,
                        padding: 16,
                        borderRadius: 12,
                        background: feedback.isCorrect ? '#ecfdf5' : '#fef2f2',
                        border: `1px solid ${feedback.isCorrect ? '#6ee7b7' : '#fca5a5'}`,
                        color: '#0f172a',
                      }}
                    >
                      <div style={{ fontWeight: 800, marginBottom: 6 }}>
                        {feedback.isCorrect
                          ? `Correct! +${feedback.earnedPoints || DIFFICULTY_POINTS[activeQ.difficulty] || 10} XP`
                          : 'Incorrect — Review Standard Explanation:'}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.92rem' }}>{activeQ.explanation}</p>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={currentIdx <= 0}
                      onClick={() => {
                        setCurrentIdx((i) => Math.max(0, i - 1));
                        setSelectedOpt(null);
                        setFeedback(null);
                      }}
                    >
                      Previous
                    </button>
                    <span style={{ alignSelf: 'center', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                      {currentIdx + 1} of {filteredQuestions.length}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={currentIdx + 1 >= filteredQuestions.length}
                      onClick={() => {
                        setCurrentIdx((i) => Math.min(filteredQuestions.length - 1, i + 1));
                        setSelectedOpt(null);
                        setFeedback(null);
                      }}
                    >
                      Next Question
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No Free MCQs match this filter. Try resetting your search.</p>
              )}
            </div>

            {/* Right Upgrade & Locked AI Preview Card */}
            <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
              <div className="card" style={{ padding: 20, border: '1.5px solid #f59e0b' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Crown size={18} color="#d97706" />
                  <strong style={{ fontSize: '1rem' }}>AI Studio &amp; Premium Bank</strong>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                  AI Question Generation, 7 Special Subjects (Odisha GK, UPSC GS, Banking, Teaching Aptitude, Reasoning), and Full-Length Timed Mocks are reserved for Premium Aspirants.
                </p>
                <Link href="/account/" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', background: '#d97706' }}>
                  Upgrade to Unlock Premium
                </Link>
              </div>

              <div className="card" style={{ padding: 20 }}>
                <h4 style={{ margin: '0 0 10px' }}>Your Free Stats</h4>
                <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
                  <div>Rank: <strong>{levelInfo.current.badge} {levelInfo.current.title}</strong></div>
                  <div>Points: <strong>{points} XP</strong></div>
                  <div>Solved: <strong>{solvedIds.length}</strong> ({accuracy}% accuracy)</div>
                  <div>Streak: <strong>{streak}</strong></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BASIC MOCK TESTS */}
        {activeTab === 'mocks' && (
          <div className="card" style={{ padding: 24 }}>
            {!runningMock ? (
              <div>
                <h2 style={{ margin: '0 0 10px' }}>Basic Free Mock Tests</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
                  Practice timed mini mock tests. Full-length 60+ minute exam mocks and PYQ archives require Premium access.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  {resources.mockTests.map((m) => (
                    <div key={m.id} className="card" style={{ padding: 18, border: '1px solid var(--border)' }}>
                      <span className="pill" style={{ background: '#ecfdf5', color: '#047857', marginBottom: 8 }}>FREE MOCK</span>
                      <h3 style={{ margin: '6px 0' }}>{m.title}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Subject: {m.subject} • Duration: {m.durationMinutes} min
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => startFreeMock(m)}>
                        Start Mock Test
                      </button>
                    </div>
                  ))}
                  <div className="card" style={{ padding: 18, border: '1px dashed #f59e0b', background: 'rgba(245,158,11,0.05)' }}>
                    <span className="pill" style={{ background: '#fef3c7', color: '#b45309', marginBottom: 8 }}>
                      <Lock size={12} /> PREMIUM EXCLUSIVE
                    </span>
                    <h3 style={{ margin: '6px 0' }}>Full-Length UPSC / SSC / OPSC Mocks &amp; PYQs</h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      Timed exam simulations with subject-wise time analysis and detailed solutions.
                    </p>
                    <Link href="/account/" className="btn btn-secondary">
                      Upgrade to Unlock
                    </Link>
                  </div>
                </div>
              </div>
            ) : mockFinished ? (
              <div>
                <h3>Mock Test Completed: {runningMock.title}</h3>
                <p>
                  Score:{' '}
                  <strong>
                    {runningMock.questions.filter((q, idx) => mockAnswers[idx] === q.correctIndex).length} / {runningMock.questions.length}
                  </strong>
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setRunningMock(null)}>
                  Back to Mock Tests
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                  <strong>{runningMock.title}</strong>
                  <span>Question {mockIdx + 1} / {runningMock.questions.length}</span>
                </div>
                <h3 style={{ marginBottom: 16 }}>{runningMock.questions[mockIdx]?.question}</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {(runningMock.questions[mockIdx]?.options || []).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={mockAnswers[mockIdx] === idx ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                      onClick={() => setMockAnswers((prev) => ({ ...prev, [mockIdx]: idx }))}
                    >
                      {['A', 'B', 'C', 'D'][idx]}. {opt}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setRunningMock(null)}>
                    Exit
                  </button>
                  {mockIdx + 1 < runningMock.questions.length ? (
                    <button type="button" className="btn btn-primary" onClick={() => setMockIdx((i) => i + 1)}>
                      Next
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => setMockFinished(true)}>
                      Finish Mock Test
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: FREE STUDY MATERIALS */}
        {activeTab === 'materials' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            {resources.materials.map((m) => (
              <div key={m.id} className="card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <span className="pill" style={{ background: '#ecfdf5', color: '#047857' }}>FREE NOTES</span>
                  <span className="pill">{m.subject}</span>
                </div>
                <h3 style={{ margin: '0 0 8px' }}>{m.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{m.content}</p>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: PROGRESS & BOOKMARKS */}
        {activeTab === 'progress' && (
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 14px' }}>My Basic Performance Report &amp; Saved MCQs</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 22 }}>
              <div className="card" style={{ padding: 14 }}><div>Total Solved</div><strong style={{ fontSize: '1.4rem' }}>{solvedIds.length}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Correct</div><strong style={{ fontSize: '1.4rem', color: '#10b981' }}>{correctIds.length}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Accuracy</div><strong style={{ fontSize: '1.4rem' }}>{accuracy}%</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Bookmarked</div><strong style={{ fontSize: '1.4rem' }}>{bookmarkedIds.length}</strong></div>
            </div>
            <h3 style={{ margin: '0 0 12px' }}>Bookmarked Free Questions</h3>
            {freeQuestions.filter((q) => bookmarkedIds.includes(q.id)).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No saved questions yet. Click &ldquo;Save MCQ&rdquo; during practice.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {freeQuestions
                  .filter((q) => bookmarkedIds.includes(q.id))
                  .map((q) => (
                    <div key={q.id} className="card" style={{ padding: 16 }}>
                      <strong>{q.question}</strong>
                      <div style={{ fontSize: '0.88rem', color: '#047857', marginTop: 6 }}>
                        Answer: {q.options?.[q.correctIndex]} — {q.explanation}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: LOCKED PREMIUM PREVIEW */}
        {activeTab === 'premium-preview' && (
          <div>
            <div className="card" style={{ padding: 24, marginBottom: 20, border: '1.5px solid #f59e0b' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <h2 style={{ margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Lock size={20} color="#d97706" /> Locked Premium Subject Categories &amp; Features
                  </h2>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    Upgrade to Premium Aspirant to unlock full question banks, AI Question Studio, PYQs, and Interview Prep.
                  </p>
                </div>
                <Link href="/account/" className="btn btn-primary" style={{ background: '#d97706' }}>
                  <Crown size={16} /> View Plans &amp; Upgrade
                </Link>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {PREMIUM_SUBJECT_CATEGORIES.map((cat) => (
                <div key={cat.id} className="card" style={{ padding: 20, position: 'relative', opacity: 0.94 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: '1.5rem' }}>{cat.icon}</span>
                    <span className="pill" style={{ background: '#fef3c7', color: '#b45309', fontWeight: 700 }}>
                      <Lock size={11} /> PREMIUM
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 6px' }}>{cat.name}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0 0 12px' }}>{cat.description}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {cat.topics.slice(0, 3).map((t) => (
                      <span key={t} className="pill" style={{ fontSize: '0.74rem' }}>{t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
