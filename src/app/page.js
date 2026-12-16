'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Layers,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AGE_GROUPS,
  CATEGORY_TREE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_POINTS,
  EDUCATION_LEVELS,
  LEVELS,
  MAIN_CATEGORIES,
} from '@/data/questions';
import { useQuiz } from '@/context/QuizContext';
import { trackQuizStart } from '@/lib/analyticsStore';
import AdminDashboardWorkspace from '@/components/AdminDashboardWorkspace';
import { ADMIN_TAB_EVENT, getCurrentUserRole, isPrivilegedRole, ROLE_CHANGED_EVENT } from '@/config/navigation';

export default function HomePage() {
  const {
    allQuestions,
    points,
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
  const [mainCategory, setMainCategory] = useState('All Categories');
  const [subCategory, setSubCategory] = useState('All Sub-Categories');
  const [difficulty, setDifficulty] = useState('All');
  const [ageGroup, setAgeGroup] = useState('All Ages');
  const [educationLevel, setEducationLevel] = useState('All Levels');
  const [search, setSearch] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [userRole, setUserRole] = useState('public');
  const [previewPublic, setPreviewPublic] = useState(false);

  useEffect(() => {
    const syncRole = () => setUserRole(getCurrentUserRole());
    const onAdminTab = (ev) => {
      if (ev?.detail?.forceDashboard) setPreviewPublic(false);
    };
    syncRole();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    window.addEventListener(ADMIN_TAB_EVENT, onAdminTab);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
      window.removeEventListener(ADMIN_TAB_EVENT, onAdminTab);
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      const topic = params.get('topic');
      const qSearch = params.get('search');
      if (cat && CATEGORY_TREE[cat]) setMainCategory(cat);
      if (topic) setSubCategory(topic);
      if (qSearch) setSearch(qSearch);
    } catch (_) {}
  }, []);

  const availableSubCategories = useMemo(() => {
    if (mainCategory !== 'All Categories' && CATEGORY_TREE[mainCategory]) {
      return CATEGORY_TREE[mainCategory];
    }
    const set = new Set();
    allQuestions.forEach((q) => {
      if (q.subCategory) set.add(q.subCategory);
    });
    return Array.from(set);
  }, [mainCategory, allQuestions]);

  // Rapid Sprint state
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintDone, setSprintDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintBonus, setSprintBonus] = useState(0);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (mode === 'saved' && !bookmarkedIds.includes(q.id)) return false;
      if (mainCategory !== 'All Categories' && q.mainCategory !== mainCategory) return false;
      if (subCategory !== 'All Sub-Categories' && q.subCategory !== subCategory && q.subject !== subCategory) return false;
      if (difficulty !== 'All') {
        if (difficulty === 'Simple') {
          if (q.difficulty !== 'Simple' && q.difficulty !== 'Easy') return false;
        } else if (q.difficulty !== difficulty) {
          return false;
        }
      }
      if (ageGroup !== 'All Ages' && q.ageGroup && q.ageGroup !== 'All Ages' && q.ageGroup !== ageGroup) return false;
      if (educationLevel !== 'All Levels' && q.educationLevel && q.educationLevel !== 'All Levels' && q.educationLevel !== educationLevel) return false;
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        const blob = `${q.question} ${q.subject} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.explanation}`.toLowerCase();
        if (!blob.includes(s)) return false;
      }
      return true;
    });
  }, [allQuestions, mode, bookmarkedIds, mainCategory, subCategory, difficulty, ageGroup, educationLevel, search]);

  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
  }, [mode, mainCategory, subCategory, difficulty, ageGroup, educationLevel, search]);

  // Rapid Sprint Timer
  useEffect(() => {
    if (!sprintActive) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setSprintActive(false);
          setSprintDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [sprintActive]);

  useEffect(() => {
    if (sprintDone) {
      const b = completeSprint(sprintCorrect, sprintIdx + (sprintCorrect > 0 ? 1 : 0));
      setSprintBonus(b);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprintDone]);

  const currentQ = filteredQuestions[currentIdx] || null;
  const accuracy = solvedIds.length > 0 ? Math.round((correctIds.length / solvedIds.length) * 100) : 0;

  function handleOptionClick(optIdx) {
    if (!currentQ || selectedOpt !== null) return;
    if (currentIdx === 0) {
      trackQuizStart({
        mainCategory: currentQ.mainCategory,
        subject: currentQ.subCategory || currentQ.subject,
        totalQuestions: filteredQuestions.length,
      });
    }
    setSelectedOpt(optIdx);
    const res = answerQuestion(currentQ, optIdx);
    setFeedback(res);
  }

  function nextQuestion() {
    if (filteredQuestions.length === 0) return;
    setSelectedOpt(null);
    setFeedback(null);
    setCurrentIdx((prev) => (prev + 1) % filteredQuestions.length);
  }

  function prevQuestion() {
    if (filteredQuestions.length === 0) return;
    setSelectedOpt(null);
    setFeedback(null);
    setCurrentIdx((prev) => (prev - 1 + filteredQuestions.length) % filteredQuestions.length);
  }

  function startSprint() {
    setSprintActive(true);
    setSprintDone(false);
    setSecondsLeft(60);
    setSprintIdx(0);
    setSprintCorrect(0);
    setSprintBonus(0);
    trackQuizStart({
      mainCategory: 'Rapid Sprint',
      subject: '1-Minute Rapid Sprint',
      totalQuestions: Math.min(8, allQuestions.length),
    });
  }

  function handleSprintAnswer(optIdx) {
    const q = allQuestions[sprintIdx % allQuestions.length];
    if (!q) return;
    if (optIdx === q.correctIndex) {
      setSprintCorrect((c) => c + 1);
    }
    answerQuestion(q, optIdx);
    if (sprintIdx + 1 >= Math.min(8, allQuestions.length)) {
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

  if (isPrivilegedRole(userRole) && !previewPublic) {
    return (
      <AdminDashboardWorkspace
        hideSidebar
        onOpenPublicView={() => setPreviewPublic(true)}
      />
    );
  }

  return (
    <>
      {isPrivilegedRole(userRole) && previewPublic && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, background: '#091a32', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>Previewing Public Student View</span>
          <button type="button" className="btn btn-gold" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => setPreviewPublic(false)}>
            Return to Admin Dashboard
          </button>
        </div>
      )}
      {/* Hero & Live XP Card */}
      <section className="hero-band">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>GK India Academy • Earn Points &amp; Level Up</span>
            </div>
            <h1 className="hero-h1">
              Test Your GK. <span>Earn Points.</span> Reach Top Levels.
            </h1>
            <p className="hero-sub">
              Practice exam-oriented Multiple Choice Questions across Mathematics, Science, History,
              Engineering, AI, Geography, and Indian Polity. Unlock higher levels as you solve!
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="#quiz-arena" className="btn btn-primary">
                <Zap size={16} /> Start Solving MCQs
              </a>
              <Link href="/levels/" className="btn btn-secondary">
                <Trophy size={16} /> View Level Roadmap
              </Link>
              <Link href="/account/" className="btn btn-secondary">
                <Sparkles size={16} /> Free Aspirant Account
              </Link>
            </div>
            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <Layers size={15} color="#2563eb" /> 12 Core Subjects
              </span>
              <span className="hero-trust-item">
                <Trophy size={15} color="#d97706" /> 7 Progressive Levels
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={15} color="#10b981" /> Instant Explanations
              </span>
            </div>
          </div>

          <div className="xp-card">
            <div className="xp-top">
              <div>
                <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 700, textTransform: 'uppercase' }}>
                  Your Current Rank
                </div>
                <div className="xp-level-title">
                  {levelInfo.current.badge} Level {levelInfo.current.level}: {levelInfo.current.title}
                </div>
              </div>
              <div
                style={{
                  background: 'rgba(245, 158, 11, 0.2)',
                  border: '1px solid rgba(245, 158, 11, 0.45)',
                  color: '#fbbf24',
                  padding: '6px 12px',
                  borderRadius: 9999,
                  fontWeight: 800,
                  fontSize: '0.9rem',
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
                  ? `${levelInfo.pointsToNext} pts to Lv.${levelInfo.next.level} (${levelInfo.next.title})`
                  : 'Top Level Reached!'}
              </span>
            </div>

            <div className="xp-stats-row">
              <div>
                <div className="xp-stat-val">{correctIds.length}/{solvedIds.length}</div>
                <div className="xp-stat-lbl">Correct / Solved</div>
              </div>
              <div>
                <div className="xp-stat-val">{accuracy}%</div>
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

      {/* Dual Aspirant Portals Selection */}
      <section style={{ padding: '32px 0 10px' }} aria-label="Choose Aspirant Learning Portal">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <span className="pill" style={{ background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, marginBottom: 8 }}>
              GKTEST ACADEMY LEARNING PORTALS
            </span>
            <h2 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.95rem)', margin: '6px 0 6px' }}>
              Choose Your Preparation Track
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Both portals share clean navigation and progress tracking—unlock AI Question Studio &amp; 7 Advanced Modules in Premium.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20 }}>
            {/* Free Aspirant Card */}
            <div
              className="card"
              style={{
                padding: 26,
                border: '1.5px solid #93c5fd',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="pill" style={{ background: '#ecfdf5', color: '#047857', fontWeight: 800 }}>
                    <BookOpen size={13} /> FREE TRACK
                  </span>
                  <span style={{ fontWeight: 800, color: '#047857', fontSize: '0.95rem' }}>₹0 / Forever</span>
                </div>
                <h3 style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>Free Aspirant Portal</h3>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.55 }}>
                  Essential exam readiness with manually curated MCQs, daily Current Affairs, basic Mock Tests, and free notes.
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'grid', gap: 6 }}>
                  <li>Topic-wise Free MCQs &amp; standard explanations</li>
                  <li>Daily Free practice &amp; basic Mini Mock Tests</li>
                  <li>Bookmarks, Progress Report &amp; Free Study Notes</li>
                </ul>
              </div>
              <Link href="/portal/free/" className="btn btn-primary" style={{ justifyContent: 'center' }}>
                <Zap size={16} /> Free Aspirant – Start Free Learning
              </Link>
            </div>

            {/* Premium Aspirant Card */}
            <div
              className="card"
              style={{
                padding: 26,
                border: '2px solid #f59e0b',
                background: 'linear-gradient(145deg, rgba(15, 39, 68, 0.04), rgba(245, 158, 11, 0.08))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="pill" style={{ background: '#fef3c7', color: '#b45309', fontWeight: 800 }}>
                    <Crown size={13} /> PREMIUM PRO
                  </span>
                  <span style={{ fontWeight: 800, color: '#b45309', fontSize: '0.95rem' }}>Plans from ₹199</span>
                </div>
                <h3 style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>Premium Aspirant Portal</h3>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: '0 0 14px', lineHeight: 1.55 }}>
                  Unlock AI-powered question generation, 7 dedicated special subjects, full-length timed mock exams &amp; PYQ analytics.
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', color: 'var(--text-secondary)', display: 'grid', gap: 6 }}>
                  <li>AI Question Studio + Curated Premium Bank</li>
                  <li>State Special GK, UPSC GS, Banking, Teaching &amp; Reasoning</li>
                  <li>Timed Mock Series, PYQs &amp; Interview Preparation</li>
                </ul>
              </div>
              <Link
                href="/portal/premium/"
                className="btn btn-primary"
                style={{ justifyContent: 'center', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
              >
                <Crown size={16} /> Premium Aspirant – Unlock Advanced Learning
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quiz Arena */}
      <section className="arena-section" id="quiz-arena">
        <div className="container">
          {/* Quick Category Ribbon */}
          <div className="category-ribbon" role="region" aria-label="Browse by Category">
            <button
              type="button"
              className={`cat-chip ${mainCategory === 'All Categories' ? 'active' : ''}`}
              onClick={() => {
                setMainCategory('All Categories');
                setSubCategory('All Sub-Categories');
                setMode('practice');
              }}
            >
              🌐 All Categories ({allQuestions.length})
            </button>
            {MAIN_CATEGORIES.map((cat) => {
              const catCount = allQuestions.filter((q) => q.mainCategory === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`cat-chip ${mainCategory === cat ? 'active' : ''}`}
                  onClick={() => {
                    setMainCategory(cat);
                    setSubCategory('All Sub-Categories');
                    setMode('practice');
                  }}
                >
                  {catIcons[cat] || '📘'} {cat} {catCount > 0 ? `(${catCount})` : ''}
                </button>
              );
            })}
          </div>

          <div className="mode-tabs" role="tablist">
            <button
              type="button"
              className={`mode-btn ${mode === 'practice' ? 'active' : ''}`}
              onClick={() => setMode('practice')}
            >
              <CheckCircle2 size={16} /> Practice Mode ({allQuestions.length})
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'sprint' ? 'active' : ''}`}
              onClick={() => setMode('sprint')}
            >
              <Timer size={16} /> 1-Minute Rapid Sprint
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === 'saved' ? 'active' : ''}`}
              onClick={() => setMode('saved')}
            >
              <Bookmark size={16} /> Saved MCQs ({bookmarkedIds.length})
            </button>
          </div>

          {mode !== 'sprint' && (
            <>
              <form
                className="filters-bar-extended"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearch((s) => s.trim());
                }}
              >
                <div style={{ display: 'flex', gap: 6, gridColumn: 'span 1' }}>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Search subjects, topics, MCQs..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search MCQs"
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '10px 14px', flexShrink: 0 }} aria-label="Search">
                    <Search size={15} />
                  </button>
                </div>
                <select
                  className="filter-select"
                  value={mainCategory}
                  onChange={(e) => {
                    setMainCategory(e.target.value);
                    setSubCategory('All Sub-Categories');
                  }}
                  aria-label="Filter by Main Category"
                >
                  <option value="All Categories">All Categories</option>
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  className="filter-select"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  aria-label="Filter by Sub-Category"
                >
                  <option value="All Sub-Categories">All Sub-Categories</option>
                  {availableSubCategories.map((sc) => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
                <select
                  className="filter-select"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  aria-label="Filter by Difficulty"
                >
                  <option value="All">All Difficulties</option>
                  {DIFFICULTY_LEVELS.map((d) => (
                    <option key={d} value={d}>{d} (+{DIFFICULTY_POINTS[d]} pts)</option>
                  ))}
                </select>
                <select
                  className="filter-select"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  aria-label="Filter by Age Group"
                >
                  {AGE_GROUPS.map((ag) => (
                    <option key={ag} value={ag}>{ag}</option>
                  ))}
                </select>
                <select
                  className="filter-select"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  aria-label="Filter by Education Level"
                >
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </form>

              {currentQ ? (
                <div className="quiz-card">
                  <div className="q-progress-track" aria-hidden="true">
                    <div
                      className="q-progress-fill"
                      style={{ width: `${Math.round(((currentIdx + 1) / filteredQuestions.length) * 100)}%` }}
                    />
                  </div>
                  <div className="quiz-meta">
                    <div className="quiz-badges">
                      <span className="q-pill subj">
                        {currentQ.mainCategory ? `${currentQ.mainCategory} › ${currentQ.subCategory || currentQ.subject}` : currentQ.subject}
                      </span>
                      <span className="q-pill diff">
                        {currentQ.difficulty} (+{DIFFICULTY_POINTS[currentQ.difficulty] || 10} pts)
                      </span>
                      {currentQ.educationLevel && (
                        <span className="q-pill exam">{currentQ.educationLevel}</span>
                      )}
                      {currentQ.ageGroup && currentQ.ageGroup !== 'All Ages' && (
                        <span className="q-pill exam">{currentQ.ageGroup}</span>
                      )}
                      <span className="q-pill exam">
                        Question {currentIdx + 1} of {filteredQuestions.length}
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
                    <button type="button" className="btn btn-primary" onClick={nextQuestion}>
                      Next Question <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="quiz-card" style={{ textAlign: 'center', padding: 48 }}>
                  <h3 style={{ color: '#0f2744', marginBottom: 8 }}>No MCQs Matched Your Filter</h3>
                  <p style={{ color: '#64748b', marginBottom: 18 }}>
                    {mode === 'saved'
                      ? 'Click Save on any question while practising to build your personal revision list.'
                      : 'Try clearing your search or selecting "All Subjects".'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setMode('practice');
                      setMainCategory('All Categories');
                      setSubCategory('All Sub-Categories');
                      setDifficulty('All');
                      setAgeGroup('All Ages');
                      setEducationLevel('All Levels');
                      setSearch('');
                    }}
                  >
                    <RotateCcw size={16} /> Show All Questions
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

              {sprintActive && allQuestions[sprintIdx % allQuestions.length] && (
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#2563eb', marginBottom: 8 }}>
                    Sprint Question {sprintIdx + 1} of {Math.min(8, allQuestions.length)}
                  </div>
                  <div className="q-text">{allQuestions[sprintIdx % allQuestions.length].question}</div>
                  <div className="options-grid">
                    {allQuestions[sprintIdx % allQuestions.length].options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="opt-btn"
                        onClick={() => handleSprintAnswer(idx)}
                      >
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
                  <h3 style={{ fontSize: '1.4rem', color: '#0f2744', marginBottom: 6 }}>
                    Sprint Complete! Score: {sprintCorrect} / {Math.min(8, allQuestions.length)}
                  </h3>
                  <p style={{ color: '#059669', fontWeight: 700, marginBottom: 18 }}>
                    +{sprintBonus} Bonus Points added to your profile!
                  </p>
                  <button type="button" className="btn btn-gold" onClick={startSprint}>
                    <RotateCcw size={16} /> Play Again
                  </button>
                </div>
              )}
            </div>
          )}
          {/* Feature Highlights + Level Roadmap Showcase */}
          <div className="feature-grid">
            <div className="feature-card">
              <div className="feature-icon-box" style={{ background: 'var(--blue-soft)', color: 'var(--blue-accent)' }}>
                <Zap size={22} />
              </div>
              <h3 style={{ fontSize: '1.08rem', color: 'var(--text-strong)', marginBottom: 6 }}>
                Earn XP &amp; Streak Bonuses
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-body)' }}>
                Score +10 to +35 points per solved MCQ depending on difficulty, plus +5 bonus points on 3+ answer streaks.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-box" style={{ background: 'var(--gold-soft)', color: '#d97706' }}>
                <Timer size={22} />
              </div>
              <h3 style={{ fontSize: '1.08rem', color: 'var(--text-strong)', marginBottom: 6 }}>
                1-Minute Rapid Sprint
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-body)' }}>
                Challenge your exam speed against a live 60-second countdown and collect speed bonus points after every sprint.
              </p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-box" style={{ background: 'var(--green-soft)', color: '#10b981' }}>
                <Award size={22} />
              </div>
              <h3 style={{ fontSize: '1.08rem', color: 'var(--text-strong)', marginBottom: 6 }}>
                All Ages &amp; Exam Levels
              </h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-body)' }}>
                Filter by Mathematics, Science, AI, Engineering, India, Geography, History, and Politics tailored to your study level.
              </p>
            </div>
          </div>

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
              <Trophy size={16} /> Explore All 7 Levels
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
