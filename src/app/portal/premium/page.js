'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Bot,
  BookOpen,
  Bookmark,
  Clock,
  Crown,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import { INDIAN_STATES_AND_UTS, PORTAL_DIFFICULTIES } from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import {
  DEFAULT_CLIENT_PLANS,
  fetchPortalResources,
  fetchSubscriptionPlans,
  getStudentToken,
  isTopicOrSubjectLocked,
} from '@/lib/portalStore';

export default function PremiumPortalPage() {
  const {
    allQuestions,
    publishedSubjects,
    accessContext,
    points,
    solvedIds,
    correctIds,
    bookmarkedIds,
    levelInfo,
    answerQuestion,
    toggleBookmark,
    addCustomQuestionsBatch,
  } = useQuiz();

  const hasPremiumAccess = Boolean(accessContext.isPremium || accessContext.isAdmin);

  const [activeTab, setActiveTab] = useState('premium-bank'); // 'premium-bank' | 'subjects' | 'ai-studio' | 'mocks' | 'analytics' | 'materials'
  const [subjectAccessFilter, setSubjectAccessFilter] = useState('all'); // 'all' | 'free' | 'premium'
  const [selectedCategory, setSelectedCategory] = useState('All Subjects');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [resources, setResources] = useState({ materials: [], mockTests: [] });
  const [plans, setPlans] = useState(DEFAULT_CLIENT_PLANS);

  // AI Question Studio (Server-protected)
  const [aiSubject, setAiSubject] = useState('State Special GK');
  const [aiTopic, setAiTopic] = useState('Odisha (History, Culture & Schemes)');
  const [aiDifficulty, setAiDifficulty] = useState('Moderate');
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [aiDrafts, setAiDrafts] = useState([]);

  // Timed Mock Exam + Time Management Tracker
  const [activeMock, setActiveMock] = useState(null);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState({});
  const [mockSecondsLeft, setMockSecondsLeft] = useState(0);
  const [mockStartedAt, setMockStartedAt] = useState(0);
  const [mockFinished, setMockFinished] = useState(false);
  const [subjectPerf, setSubjectPerf] = useState({});

  useEffect(() => {
    fetchSubscriptionPlans().then(setPlans).catch(() => {});
  }, []);

  useEffect(() => {
    if (!hasPremiumAccess) {
      setResources({ materials: [], mockTests: [] });
      return;
    }
    fetchPortalResources('premium', accessContext.isAdmin ? 'gktest-admin-urmilasamal100@gmail.com' : '').then((res) => {
      if (!res.forbidden) {
        setResources({ materials: res.materials, mockTests: res.mockTests });
      }
    });
  }, [hasPremiumAccess, accessContext.isAdmin]);

  useEffect(() => {
    if (!activeMock || mockFinished) return;
    if (mockSecondsLeft <= 0) {
      setMockFinished(true);
      return;
    }
    const t = setTimeout(() => setMockSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [activeMock, mockFinished, mockSecondsLeft]);

  const visibleSubjectsList = useMemo(() => {
    return publishedSubjects.filter((s) => {
      if (subjectAccessFilter === 'free' && s.accessLevel === 'premium') return false;
      if (subjectAccessFilter === 'premium' && s.accessLevel !== 'premium') return false;
      return true;
    });
  }, [publishedSubjects, subjectAccessFilter]);

  const selectedSubjectObj = useMemo(
    () => publishedSubjects.find((s) => s.name === selectedCategory) || null,
    [publishedSubjects, selectedCategory]
  );

  const topicOptions = useMemo(() => {
    if (!selectedSubjectObj) return [];
    return selectedSubjectObj.topics || [];
  }, [selectedSubjectObj]);

  // Premium users see ALL Free + ALL Premium questions seamlessly
  const completePool = useMemo(() => {
    if (!hasPremiumAccess) return [];
    return allQuestions;
  }, [hasPremiumAccess, allQuestions]);

  const filteredQuestions = useMemo(() => {
    return completePool.filter((q) => {
      if (selectedCategory !== 'All Subjects' && q.mainCategory !== selectedCategory && q.subject !== selectedCategory) {
        return false;
      }
      if (selectedTopic !== 'All Topics' && q.subCategory !== selectedTopic && q.subject !== selectedTopic) {
        return false;
      }
      if (stateFilter !== 'All States & UTs') {
        const blob = `${q.stateTag || ''} ${q.subCategory || ''} ${q.question || ''}`.toLowerCase();
        if (!blob.includes(stateFilter.split(' ')[0].toLowerCase())) return false;
      }
      if (difficultyFilter !== 'All') {
        const d = q.difficulty || 'Moderate';
        if (difficultyFilter === 'Easy' && d !== 'Easy' && d !== 'Simple') return false;
        else if (difficultyFilter === 'Moderate' && d !== 'Moderate' && d !== 'Medium') return false;
        else if (difficultyFilter === 'Difficult' && d !== 'Difficult' && d !== 'Hard') return false;
        else if (difficultyFilter === 'Advanced' && d !== 'Advanced' && d !== 'Very Difficult') return false;
      }
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase();
        if (!`${q.question} ${q.mainCategory} ${q.subCategory} ${q.explanation || ''}`.toLowerCase().includes(s)) {
          return false;
        }
      }
      return true;
    });
  }, [completePool, selectedCategory, selectedTopic, stateFilter, difficultyFilter, searchQuery]);

  function handleAnswer(idx) {
    const activeQ = filteredQuestions[currentIdx];
    if (!activeQ || selectedOpt !== null) return;
    setSelectedOpt(idx);
    const res = answerQuestion(activeQ, idx);
    setFeedback(res);
    setSubjectPerf((prev) => {
      const cat = activeQ.mainCategory || activeQ.subject || 'General';
      const cur = prev[cat] || { attempts: 0, correct: 0 };
      return {
        ...prev,
        [cat]: {
          attempts: cur.attempts + 1,
          correct: cur.correct + (res.isCorrect ? 1 : 0),
        },
      };
    });
  }

  async function handleGenerateAi(e) {
    e.preventDefault();
    setAiLoading(true);
    setAiStatus(null);
    try {
      const token = getStudentToken();
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['X-Student-Token'] = token;
      if (accessContext.isAdmin) headers['X-Admin-Auth'] = 'gktest-admin-urmilasamal100@gmail.com';

      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          provider: 'gemini',
          mainCategory: aiSubject,
          subject: aiSubject,
          topic: aiTopic,
          difficulty: aiDifficulty,
          count: aiCount,
          saveForReview: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI generation failed');
      }
      setAiDrafts(data.questions || []);
      if (data.questions?.length && accessContext.isAdmin) {
        addCustomQuestionsBatch(data.questions);
      }
      setAiStatus({
        type: 'success',
        msg: `Generated ${data.questions?.length || 0} original questions (${data.submittedForReview ? 'Submitted to Admin Review Queue before Premium Bank publish' : 'Published directly'}).`,
      });
    } catch (err) {
      setAiStatus({ type: 'error', msg: err.message });
    } finally {
      setAiLoading(false);
    }
  }

  function startTimedMock(mock) {
    const matching = completePool.filter((q) => mock.questionIds.includes(q.id));
    const list = matching.length > 0 ? matching : completePool.slice(0, 8);
    setActiveMock({ ...mock, questions: list });
    setMockIdx(0);
    setMockAnswers({});
    setMockSecondsLeft((mock.durationMinutes || 15) * 60);
    setMockStartedAt(Date.now());
    setMockFinished(false);
  }

  // SERVER-VERIFIED GATE FOR NON-PREMIUM VISITORS / FREE STUDENTS
  if (!hasPremiumAccess) {
    return (
      <div style={{ paddingBottom: 60 }}>
        <section className="hero-band" style={{ padding: '48px 0 40px', background: 'linear-gradient(135deg, #0b1e3b, #1e1b4b)' }}>
          <div className="container">
            <div className="hero-badge" style={{ background: 'rgba(245, 158, 11, 0.2)', borderColor: '#f59e0b', color: '#fde68a' }}>
              <Crown size={14} />
              <span>GKTest Academy • Premium Aspirant Portal</span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', margin: '10px 0', color: '#ffffff' }}>
              Unlock Advanced AI &amp; Exam-Ready Mastery
            </h1>
            <p style={{ color: '#cbd5e1', maxWidth: 680 }}>
              Server-verified subscription required. Unlock all {publishedSubjects.length} subjects (Free + Premium-exclusive modules), AI MCQ Studio, Timed Mock Exams, PYQs, and Interview Prep.
            </p>
          </div>
        </section>

        <div className="container" style={{ marginTop: 28 }}>
          <div className="card" style={{ padding: 28, border: '2px solid #f59e0b', marginBottom: 26 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div>
                <span className="pill" style={{ background: '#fef3c7', color: '#b45309', fontWeight: 800 }}>
                  <Lock size={12} /> PREMIUM ACCESS REQUIRED
                </span>
                <h2 style={{ margin: '10px 0 6px' }}>
                  {accessContext.subscription?.status === 'expired'
                    ? 'Your Premium Subscription Has Expired'
                    : 'Premium Content Is Protected'}
                </h2>
                <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 620 }}>
                  Free aspirant accounts cannot unlock Premium MCQs, AI Question Studio, or full-length mock examinations. Sign in and complete server-verified payment activation to unlock immediately.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link href="/account/" className="btn btn-primary" style={{ background: '#d97706' }}>
                  <Crown size={16} /> Upgrade / Sign In
                </Link>
                <Link href="/portal/free/" className="btn btn-secondary">
                  Continue in Free Portal
                </Link>
              </div>
            </div>
          </div>

          <h2 style={{ marginBottom: 14 }}>Complete Unified Subject Catalog ({publishedSubjects.length} Subjects)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 28 }}>
            {publishedSubjects.map((cat) => {
              const isPrem = cat.accessLevel === 'premium';
              return (
                <div key={cat.id} className="card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '1.5rem' }}>{cat.icon}</span>
                    <span
                      className="pill"
                      style={{
                        background: isPrem ? '#fef3c7' : '#ecfdf5',
                        color: isPrem ? '#b45309' : '#047857',
                        fontWeight: 700,
                      }}
                    >
                      {isPrem ? '🔒 Premium' : '✓ Free Included'}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 6px' }}>{cat.name}</h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{cat.description}</p>
                </div>
              );
            })}
          </div>

          <h2 style={{ marginBottom: 14 }}>Subscription Plans</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            {plans.map((p) => (
              <div key={p.id} className="card" style={{ padding: 20, border: p.billingCycle === 'annual' ? '2px solid #f59e0b' : '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase' }}>{p.billingCycle}</div>
                <h3 style={{ margin: '4px 0 8px' }}>{p.name}</h3>
                <div style={{ fontSize: '1.7rem', fontWeight: 900, marginBottom: 10 }}>
                  ₹{p.priceInr} <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ {p.durationDays} days</span>
                </div>
                <ul style={{ margin: '0 0 14px', paddingLeft: 18, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {(p.features || []).map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Link href="/account/" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                  Select Plan
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // VERIFIED PREMIUM / ADMIN WORKSPACE (ALL FREE + ALL PREMIUM SUBJECTS & CONTENT)
  const activeQ = filteredQuestions[currentIdx] || null;
  const totalAccuracy = solvedIds.length > 0 ? Math.round((correctIds.length / solvedIds.length) * 100) : 0;

  return (
    <div style={{ paddingBottom: 60 }}>
      <section className="hero-band" style={{ padding: '44px 0 36px', background: 'linear-gradient(135deg, #0b1e3b, #1e1b4b)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="hero-badge" style={{ background: 'rgba(245, 158, 11, 0.2)', borderColor: '#f59e0b', color: '#fde68a' }}>
              <Crown size={14} />
              <span>GKTest Academy • Premium Aspirant Active</span>
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.5rem)', margin: '8px 0', color: '#ffffff' }}>
              Premium Aspirant Learning Suite
            </h1>
            <p style={{ margin: 0, color: '#cbd5e1' }}>
              Full Access to All {publishedSubjects.length} Free &amp; Premium Subjects • AI Studio • Timed Mocks &amp; PYQs • Interview Prep
            </p>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 14, padding: '10px 16px', color: '#fff' }}>
            <div style={{ fontSize: '0.72rem', color: '#fde68a', fontWeight: 700 }}>MEMBERSHIP STATUS</div>
            <div style={{ fontWeight: 800 }}>
              {accessContext.isAdmin ? 'Admin Full Access' : 'Premium Active (All Free + Premium Unlocked)'}
              {accessContext.subscription?.expiresAt
                ? ` • Valid till ${new Date(accessContext.subscription.expiresAt).toLocaleDateString()}`
                : ''}
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: 26 }}>
        {/* Unified Shared Tab Bar */}
        <div className="card" style={{ padding: 14, marginBottom: 22, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'premium-bank', label: `All MCQs: Free + Premium (${completePool.length})`, icon: Crown },
            { id: 'subjects', label: `All Subjects (${publishedSubjects.length})`, icon: BookOpen },
            { id: 'ai-studio', label: 'AI Question Studio', icon: Bot },
            { id: 'mocks', label: `Timed Mocks & PYQs (${resources.mockTests.length})`, icon: Clock },
            { id: 'analytics', label: 'Strengths & Time Analytics', icon: BarChart3 },
            { id: 'materials', label: `All Study Notes & Interview (${resources.materials.length})`, icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '8px 14px', fontSize: '0.86rem' }}
              >
                <Icon size={15} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Complete Subject Ribbon (All Free + All Premium Subjects) */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 18 }}>
          <button
            type="button"
            className={selectedCategory === 'All Subjects' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            onClick={() => {
              setSelectedCategory('All Subjects');
              setSelectedTopic('All Topics');
              setActiveTab('premium-bank');
            }}
          >
            All Subjects ({publishedSubjects.length})
          </button>
          {publishedSubjects.map((c) => (
            <button
              key={c.id}
              type="button"
              className={selectedCategory === c.name ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                setSelectedCategory(c.name);
                setSelectedTopic('All Topics');
                setActiveTab('premium-bank');
                setCurrentIdx(0);
              }}
            >
              <span>{c.icon} {c.name}</span>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '2px 6px',
                  borderRadius: 999,
                  background: c.accessLevel === 'premium' ? '#fef3c7' : '#ecfdf5',
                  color: c.accessLevel === 'premium' ? '#b45309' : '#047857',
                }}
              >
                {c.accessLevel === 'premium' ? 'PREMIUM' : 'FREE'}
              </span>
            </button>
          ))}
        </div>

        {/* TAB 1: UNIFIED PRACTICE BANK */}
        {activeTab === 'premium-bank' && (
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 14 }}>
              <input
                className="input"
                placeholder="Search All Free & Premium MCQs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select
                className="select"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedTopic('All Topics');
                  setCurrentIdx(0);
                }}
              >
                <option value="All Subjects">All {publishedSubjects.length} Subjects (Free + Premium)</option>
                <optgroup label="Free Subjects">
                  {publishedSubjects.filter((s) => s.accessLevel !== 'premium').map((c) => (
                    <option key={c.id} value={c.name}>{c.name} (Free)</option>
                  ))}
                </optgroup>
                <optgroup label="Premium Subjects">
                  {publishedSubjects.filter((s) => s.accessLevel === 'premium').map((c) => (
                    <option key={c.id} value={c.name}>{c.name} (Premium)</option>
                  ))}
                </optgroup>
              </select>
              <select className="select" value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)}>
                <option value="All Topics">All Topics</option>
                {topicOptions.map((t) => {
                  const tName = typeof t === 'string' ? t : t.name;
                  const tTier = typeof t === 'object' && t.accessLevel === 'premium' ? 'Premium' : 'Free';
                  return (
                    <option key={tName} value={tName}>
                      {tName} ({tTier})
                    </option>
                  );
                })}
              </select>
              {selectedCategory === 'State Special GK' && (
                <select className="select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                  {INDIAN_STATES_AND_UTS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              )}
              <select className="select" value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)}>
                <option value="All">All Difficulties</option>
                {PORTAL_DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {topicOptions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                {topicOptions.map((t) => {
                  const tName = typeof t === 'string' ? t : t.name;
                  const tPrem = (typeof t === 'object' && t.accessLevel === 'premium') || selectedSubjectObj?.accessLevel === 'premium';
                  return (
                    <button
                      key={tName}
                      type="button"
                      onClick={() => setSelectedTopic(selectedTopic === tName ? 'All Topics' : tName)}
                      className="pill"
                      style={{
                        cursor: 'pointer',
                        border: selectedTopic === tName ? '1.5px solid #2563eb' : '1px solid var(--border)',
                        background: tPrem ? '#fef3c7' : '#ecfdf5',
                        color: tPrem ? '#b45309' : '#047857',
                        fontWeight: 600,
                      }}
                    >
                      {tName} ({tPrem ? 'Premium Unlocked' : 'Free'})
                    </button>
                  );
                })}
              </div>
            )}

            {activeQ ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(() => {
                      const isBoth = activeQ.accessTier === 'both';
                      const isPremItem =
                        !isBoth &&
                        (activeQ.accessTier === 'premium' ||
                          isTopicOrSubjectLocked(publishedSubjects, activeQ.mainCategory, activeQ.subCategory));
                      return (
                        <span
                          className="pill"
                          style={{
                            background: isBoth ? '#e0e7ff' : isPremItem ? '#fef3c7' : '#ecfdf5',
                            color: isBoth ? '#3730a3' : isPremItem ? '#b45309' : '#047857',
                            fontWeight: 800,
                          }}
                        >
                          {isBoth ? 'FREE + PREMIUM' : isPremItem ? 'PREMIUM UNLOCKED' : 'FREE TOPIC ACCESS'}
                        </span>
                      );
                    })()}
                    <span className="pill">{activeQ.mainCategory}</span>
                    <span className="pill">{activeQ.subCategory}</span>
                    <span className="pill">{activeQ.difficulty}</span>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={() => toggleBookmark(activeQ.id)}>
                    <Bookmark size={14} fill={bookmarkedIds.includes(activeQ.id) ? 'currentColor' : 'none'} />
                    {bookmarkedIds.includes(activeQ.id) ? 'Saved' : 'Bookmark'}
                  </button>
                </div>

                <h3 style={{ fontSize: '1.16rem', margin: '0 0 18px', lineHeight: 1.5 }}>
                  Q{currentIdx + 1}. {activeQ.question}
                </h3>

                <div style={{ display: 'grid', gap: 10 }}>
                  {(activeQ.options || []).map((opt, idx) => {
                    const picked = selectedOpt === idx;
                    const right = idx === activeQ.correctIndex;
                    let bg = 'var(--surface)';
                    let border = 'var(--border)';
                    if (selectedOpt !== null) {
                      if (right) {
                        bg = '#ecfdf5';
                        border = '#10b981';
                      } else if (picked) {
                        bg = '#fef2f2';
                        border = '#ef4444';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={selectedOpt !== null}
                        onClick={() => handleAnswer(idx)}
                        style={{
                          textAlign: 'left',
                          padding: '13px 16px',
                          borderRadius: 12,
                          border: `1.5px solid ${border}`,
                          background: bg,
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <strong style={{ marginRight: 10 }}>{['A', 'B', 'C', 'D'][idx]}.</strong> {opt}
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div style={{ marginTop: 18, padding: 16, borderRadius: 12, background: feedback.isCorrect ? '#ecfdf5' : '#fef2f2', color: '#0f172a' }}>
                    <strong>{feedback.isCorrect ? 'Correct! Detailed Solution:' : 'Incorrect — Detailed Solution:'}</strong>
                    <p style={{ margin: '6px 0 0' }}>{activeQ.explanation}</p>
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
                  <span>{currentIdx + 1} / {filteredQuestions.length}</span>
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
                    Next
                  </button>
                </div>
              </div>
            ) : (
              <p>No matching questions found in this filter.</p>
            )}
          </div>
        )}

        {/* TAB 2: COMPLETE UNIFIED SUBJECT DIRECTORY (ALL FREE + PREMIUM ACCESSIBLE) */}
        {activeTab === 'subjects' && (
          <div>
            <div className="card" style={{ padding: 18, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: '0 0 4px' }}>All Subjects Unlocked ({publishedSubjects.length})</h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Your Premium status automatically unlocks all Free and Premium subjects &amp; topics.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {['all', 'free', 'premium'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={subjectAccessFilter === f ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ padding: '6px 12px', fontSize: '0.82rem', textTransform: 'capitalize' }}
                    onClick={() => setSubjectAccessFilter(f)}
                  >
                    {f} ({f === 'all' ? publishedSubjects.length : publishedSubjects.filter((s) => s.accessLevel === f).length})
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
              {visibleSubjectsList.map((subj) => {
                const isPrem = subj.accessLevel === 'premium';
                const qCount = completePool.filter((q) => q.mainCategory === subj.name).length;
                return (
                  <div key={subj.id} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontSize: '1.5rem' }}>{subj.icon}</span>
                        <span
                          className="pill"
                          style={{
                            background: isPrem ? '#fef3c7' : '#ecfdf5',
                            color: isPrem ? '#b45309' : '#047857',
                            fontWeight: 800,
                          }}
                        >
                          {isPrem ? '👑 PREMIUM UNLOCKED' : '✓ FREE + INCLUDED'}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 6px' }}>{subj.name}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '0 0 10px' }}>{subj.description}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {(subj.topics || []).slice(0, 5).map((t) => {
                          const tName = typeof t === 'string' ? t : t.name;
                          return (
                            <span key={tName} className="pill" style={{ fontSize: '0.72rem' }}>
                              {tName}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setSelectedCategory(subj.name);
                        setSelectedTopic('All Topics');
                        setActiveTab('premium-bank');
                        setCurrentIdx(0);
                      }}
                    >
                      Practice Subject ({qCount} MCQs)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: AI QUESTION STUDIO */}
        {activeTab === 'ai-studio' && (
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 8px' }}>AI-Powered Exam Question Studio</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Generate original MCQs across ANY Free or Premium subject (including State Special GK for Odisha, Indian States &amp; UTs).
            </p>
            <form onSubmit={handleGenerateAi} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 18 }}>
              <div>
                <label className="label">Subject</label>
                <select
                  className="select"
                  value={aiSubject}
                  onChange={(e) => {
                    const name = e.target.value;
                    setAiSubject(name);
                    const found = publishedSubjects.find((c) => c.name === name);
                    const firstTopic = found?.topics?.[0];
                    setAiTopic(typeof firstTopic === 'string' ? firstTopic : firstTopic?.name || name);
                  }}
                >
                  {publishedSubjects.map((c) => (
                    <option key={c.id} value={c.name}>{c.name} ({c.accessLevel})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Topic / State Focus</label>
                <input className="input" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} />
              </div>
              <div>
                <label className="label">Difficulty</label>
                <select className="select" value={aiDifficulty} onChange={(e) => setAiDifficulty(e.target.value)}>
                  {PORTAL_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Question Count</label>
                <select className="select" value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))}>
                  {[3, 5, 10, 15].map((n) => (
                    <option key={n} value={n}>{n} MCQs</option>
                  ))}
                </select>
              </div>
              <div style={{ alignSelf: 'end' }}>
                <button type="submit" className="btn btn-primary" disabled={aiLoading}>
                  {aiLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} Generate Premium Set
                </button>
              </div>
            </form>

            {aiStatus && (
              <div style={{ padding: 12, borderRadius: 10, marginBottom: 14, background: aiStatus.type === 'success' ? '#ecfdf5' : '#fef2f2', color: '#0f172a' }}>
                {aiStatus.msg}
              </div>
            )}

            {aiDrafts.length > 0 && (
              <div style={{ display: 'grid', gap: 12 }}>
                {aiDrafts.map((q, idx) => (
                  <div key={q.id} className="card" style={{ padding: 16 }}>
                    <span className="pill" style={{ background: '#fef3c7', color: '#b45309', marginBottom: 6 }}>
                      Status: {q.approvalStatus}
                    </span>
                    <div style={{ fontWeight: 700, marginBottom: 6 }}>{idx + 1}. {q.question}</div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Answer: {q.options?.[q.correctIndex]} — {q.explanation}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TIMED MOCK EXAMS & PYQS */}
        {activeTab === 'mocks' && (
          <div className="card" style={{ padding: 24 }}>
            {!activeMock ? (
              <div>
                <h2 style={{ margin: '0 0 10px' }}>All Timed Mock Exams &amp; Previous Year Papers (Free + Premium)</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  {resources.mockTests.map((m) => (
                    <div key={m.id} className="card" style={{ padding: 18 }}>
                      <span
                        className="pill"
                        style={{
                          background: m.accessTier === 'premium' ? '#fef3c7' : '#ecfdf5',
                          color: m.accessTier === 'premium' ? '#b45309' : '#047857',
                          marginBottom: 8,
                        }}
                      >
                        {m.isPyq ? `PYQ ARCHIVE (${m.yearLabel})` : m.accessTier === 'premium' ? 'PREMIUM MOCK' : 'FREE MOCK'}
                      </span>
                      <h3 style={{ margin: '6px 0' }}>{m.title}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {m.subject} • {m.durationMinutes} min timer
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => startTimedMock(m)}>
                        Start Timed Exam
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : mockFinished ? (
              <div>
                <h3>Exam Completed: {activeMock.title}</h3>
                <p>
                  Correct Answers:{' '}
                  <strong>
                    {activeMock.questions.filter((q, idx) => mockAnswers[idx] === q.correctIndex).length} / {activeMock.questions.length}
                  </strong>{' '}
                  • Time Spent: {Math.max(1, Math.round((Date.now() - mockStartedAt) / 1000))} sec
                </p>
                <div style={{ display: 'grid', gap: 10, margin: '16px 0' }}>
                  {activeMock.questions.map((q, idx) => (
                    <div key={q.id} className="card" style={{ padding: 14 }}>
                      <strong>{idx + 1}. {q.question}</strong>
                      <div style={{ fontSize: '0.86rem', marginTop: 4, color: mockAnswers[idx] === q.correctIndex ? '#047857' : '#b91c1c' }}>
                        Your Choice: {mockAnswers[idx] !== undefined ? q.options[mockAnswers[idx]] : 'Unanswered'} | Correct: {q.options[q.correctIndex]}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{q.explanation}</div>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setActiveMock(null)}>
                  Back to Mock Library
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <strong>{activeMock.title}</strong>
                  <span className="pill" style={{ background: '#fee2e2', color: '#991b1b', fontWeight: 800 }}>
                    <Clock size={13} /> {Math.floor(mockSecondsLeft / 60)}:{String(mockSecondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
                <h3 style={{ marginBottom: 16 }}>Q{mockIdx + 1}. {activeMock.questions[mockIdx]?.question}</h3>
                <div style={{ display: 'grid', gap: 10 }}>
                  {(activeMock.questions[mockIdx]?.options || []).map((opt, idx) => (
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
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setMockIdx((i) => Math.max(0, i - 1))}>
                    Prev
                  </button>
                  {mockIdx + 1 < activeMock.questions.length ? (
                    <button type="button" className="btn btn-primary" onClick={() => setMockIdx((i) => i + 1)}>
                      Next
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => setMockFinished(true)}>
                      Submit Mock Exam
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: STRENGTHS & WEAKNESSES ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 14px' }}>Performance Analytics &amp; Subject Strengths</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 20 }}>
              <div className="card" style={{ padding: 14 }}><div>Level</div><strong>{levelInfo.current.badge} {levelInfo.current.title}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Total Solved</div><strong>{solvedIds.length}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Accuracy</div><strong>{totalAccuracy}%</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Total XP</div><strong>{points}</strong></div>
            </div>
            <h3 style={{ margin: '0 0 10px' }}>Subject-Wise Session Breakdown</h3>
            {Object.keys(subjectPerf).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Answer questions across any subject to generate live strength &amp; weakness metrics.</p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {Object.entries(subjectPerf).map(([cat, stat]) => {
                  const pct = Math.round((stat.correct / stat.attempts) * 100);
                  return (
                    <div key={cat} className="card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <strong>{cat}</strong>
                        <span>{stat.correct}/{stat.attempts} ({pct}%) — {pct >= 70 ? 'Strength' : 'Needs Revision'}</span>
                      </div>
                      <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: pct >= 70 ? '#10b981' : '#f59e0b', borderRadius: 999 }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: ALL STUDY NOTES (FREE + EXCLUSIVE PREMIUM) */}
        {activeTab === 'materials' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            {resources.materials.map((m) => (
              <div key={m.id} className="card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <span className="pill" style={{ background: m.accessTier === 'premium' ? '#fef3c7' : '#ecfdf5', color: m.accessTier === 'premium' ? '#b45309' : '#047857' }}>
                    {m.accessTier === 'premium' ? 'EXCLUSIVE PREMIUM' : 'FREE NOTES'}
                  </span>
                  <span className="pill">{m.subject}</span>
                </div>
                <h3 style={{ margin: '0 0 8px' }}>{m.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
