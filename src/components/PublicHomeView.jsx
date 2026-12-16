'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Crown,
  Flame,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  Target,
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

export default function PublicHomeView({ previewMode = false }) {
  const {
    allQuestions,
    freeQuestions,
    publishedSubjects,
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

  useEffect(() => {
    if (previewMode) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      const topic = params.get('topic');
      const qSearch = params.get('search');
      if (cat && CATEGORY_TREE[cat]) setMainCategory(cat);
      if (topic) setSubCategory(topic);
      if (qSearch) setSearch(qSearch);
    } catch (_) {}
  }, [previewMode]);

  // In Admin Public View preview, simulate exactly what public/free visitors see
  const publicPool = previewMode ? freeQuestions : allQuestions;

  const availableSubCategories = useMemo(() => {
    if (mainCategory !== 'All Categories' && CATEGORY_TREE[mainCategory]) {
      return CATEGORY_TREE[mainCategory];
    }
    const set = new Set();
    publicPool.forEach((q) => {
      if (q.subCategory) set.add(q.subCategory);
    });
    return Array.from(set);
  }, [mainCategory, publicPool]);

  const [sprintActive, setSprintActive] = useState(false);
  const [sprintDone, setSprintDone] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [sprintIdx, setSprintIdx] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintBonus, setSprintBonus] = useState(0);

  const filteredQuestions = useMemo(() => {
    return publicPool.filter((q) => {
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
        const hay = `${q.question} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.subject || ''} ${q.exam || ''} ${q.explanation || ''}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [publicPool, mode, mainCategory, subCategory, difficulty, ageGroup, educationLevel, search, bookmarkedIds]);

  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
  }, [mode, mainCategory, subCategory, difficulty, ageGroup, educationLevel, search]);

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

  const currentQ = filteredQuestions[currentIdx] || null;
  const accuracy = solvedIds.length > 0 ? Math.round((correctIds.length / solvedIds.length) * 100) : 0;

  function handleOptionClick(optIndex) {
    if (!currentQ || selectedOpt !== null) return;
    setSelectedOpt(optIndex);
    const res = answerQuestion(currentQ, optIndex);
    setFeedback(res);
  }

  function nextQuestion() {
    if (filteredQuestions.length === 0) return;
    setCurrentIdx((i) => (i + 1) % filteredQuestions.length);
    setSelectedOpt(null);
    setFeedback(null);
  }

  function prevQuestion() {
    if (filteredQuestions.length === 0) return;
    setCurrentIdx((i) => (i - 1 + filteredQuestions.length) % filteredQuestions.length);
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

  function handleSprintAnswer(optIndex) {
    const sprintList = publicPool.slice(0, 8);
    const q = sprintList[sprintIdx];
    if (!q) return;
    if (optIndex === q.correctIndex) {
      setSprintCorrect((c) => c + 1);
    }
    if (sprintIdx + 1 >= Math.min(8, publicPool.length)) {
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
      {/* SECTION 1: Hero Band & Live XP Rank Card */}
      <section className="hero-band">
        <div className="container hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={14} />
              <span>GK India Academy • LEARN • PRACTICE • SUCCEED</span>
            </div>
            <h1 className="hero-h1">
              Welcome to <span>GK India Academy</span>
            </h1>
            <p className="hero-sub">
              Your Trusted Learning Platform for General Knowledge, Current Affairs and Competitive Exam
              Preparation. Practice smart, earn XP, and climb to the top rank!
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href="#quiz-arena" className="btn btn-primary">
                <Zap size={16} /> Start Practising MCQs
              </a>
              <Link href="/portal/free/" className="btn btn-secondary">
                <BookOpen size={16} /> Open Free Portal
              </Link>
              <Link href="/subjects/" className="btn btn-secondary">
                <Layers size={16} /> Explore All Subjects
              </Link>
            </div>
            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <Layers size={15} color="#2563eb" /> {publishedSubjects.length} Unified Subjects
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

      {/* SECTION 2: THREE ATTRACTIVE HOME CARDS (FREE PAGE, PREMIUM PAGE, LEVEL ROADMAP) */}
      <section style={{ padding: '38px 0 18px' }} aria-label="GK India Academy Core Portals and Level Roadmap">
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <span className="pill" style={{ background: '#eff6ff', color: '#1d4ed8', fontWeight: 800, marginBottom: 8 }}>
              CHOOSE HOW YOU LEARN &amp; LEVEL UP
            </span>
            <h2 style={{ fontSize: 'clamp(1.45rem, 2.6vw, 2rem)', margin: '6px 0 6px' }}>
              Start Free, Unlock Premium Mastery, or Climb All 7 Ranks
            </h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Prepare Smart. Learn More. Succeed. Everything structured clearly for Indian competitive exams.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 20 }}>
            {/* Box 1: Free Portal Card */}
            <div
              className="card"
              style={{
                padding: 24,
                border: '1.5px solid #10b981',
                background: 'linear-gradient(155deg, rgba(16, 185, 129, 0.06), rgba(37, 99, 235, 0.03))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="pill" style={{ background: '#ecfdf5', color: '#047857', fontWeight: 800 }}>
                    <BookOpen size={13} /> FREE PAGE
                  </span>
                  <span style={{ fontWeight: 800, color: '#047857', fontSize: '0.92rem' }}>₹0 • Open Access</span>
                </div>
                <h3 style={{ fontSize: '1.3rem', margin: '0 0 8px' }}>Free Aspirant Portal</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.55 }}>
                  Build a rock-solid foundation every day without paying a rupee:
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'grid', gap: 7 }}>
                  <li>Curated Free MCQs across 12 core GK &amp; exam subjects</li>
                  <li>Daily practice quota, basic mock tests &amp; Current Affairs</li>
                  <li>Standard explanations, bookmarks &amp; free study notes</li>
                </ul>
              </div>
              <Link href="/portal/free/" className="btn btn-primary" style={{ justifyContent: 'center', background: '#059669' }}>
                <BookOpen size={16} /> Open Free Page <ArrowRight size={15} />
              </Link>
            </div>

            {/* Box 2: Premium Portal Card */}
            <div
              className="card"
              style={{
                padding: 24,
                border: '2px solid #f59e0b',
                background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.11), rgba(15, 39, 68, 0.05))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="pill" style={{ background: '#fef3c7', color: '#b45309', fontWeight: 800 }}>
                    <Crown size={13} /> PREMIUM PAGE
                  </span>
                  <span style={{ fontWeight: 800, color: '#b45309', fontSize: '0.92rem' }}>From ₹199</span>
                </div>
                <h3 style={{ fontSize: '1.3rem', margin: '0 0 8px' }}>Premium Aspirant Portal</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.55 }}>
                  Serious exam edge powered by AI practice and specialized modules:
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'grid', gap: 7 }}>
                  <li>AI Question Studio + Unlimited custom topic generation</li>
                  <li>All {publishedSubjects.length} subjects (incl. State Special GK, UPSC GS, Banking)</li>
                  <li>Full-length timed mock exams, PYQs &amp; Interview Prep</li>
                </ul>
              </div>
              <Link
                href="/portal/premium/"
                className="btn btn-primary"
                style={{ justifyContent: 'center', background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}
              >
                <Crown size={16} /> Open Premium Page <ArrowRight size={15} />
              </Link>
            </div>

            {/* Box 3: Level Roadmap Card */}
            <div
              className="card"
              style={{
                padding: 24,
                border: '1.5px solid #6366f1',
                background: 'linear-gradient(155deg, rgba(99, 102, 241, 0.08), rgba(14, 165, 233, 0.04))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span className="pill" style={{ background: '#eef2ff', color: '#4338ca', fontWeight: 800 }}>
                    <Trophy size={13} /> LEVEL ROADMAP
                  </span>
                  <span style={{ fontWeight: 800, color: '#4338ca', fontSize: '0.92rem' }}>
                    Lv.{levelInfo.current.level} ({points} XP)
                  </span>
                </div>
                <h3 style={{ fontSize: '1.3rem', margin: '0 0 8px' }}>7-Level Rank Progression</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.55 }}>
                  Stay motivated with streaks, achievement badges, and XP milestones:
                </p>
                <div style={{ display: 'grid', gap: 6 }}>
                  {LEVELS.slice(0, 4).map((lv) => {
                    const reached = points >= lv.minPoints;
                    return (
                      <div
                        key={lv.level}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.82rem',
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: reached ? 'rgba(99, 102, 241, 0.12)' : 'var(--surface)',
                          fontWeight: reached ? 700 : 500,
                        }}
                      >
                        <span>{lv.badge} Lv.{lv.level} {lv.title}</span>
                        <span>{lv.minPoints}+ pts</span>
                      </div>
                    );
                  })}
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309', padding: '2px 4px' }}>
                    👑 Up to Lv.7 Grandmaster Aspirant (1,200+ pts)
                  </div>
                </div>
              </div>
              <Link href="/levels/" className="btn btn-primary" style={{ justifyContent: 'center', background: '#4f46e5' }}>
                <Trophy size={16} /> Open Level Roadmap <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: SCROLL-DOWN SUBJECTS EXPLORER (ONE BY ONE) */}
      <section style={{ padding: '32px 0 18px' }} aria-label="Explore Subjects Section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div>
              <span className="pill" style={{ background: '#f0fdf4', color: '#15803d', fontWeight: 800, marginBottom: 6 }}>
                COMPLETE SYLLABUS COVERAGE
              </span>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.3vw, 1.85rem)', margin: 0 }}>
                Subjects &amp; Specialised Study Tracks ({publishedSubjects.length})
              </h2>
            </div>
            <Link href="/subjects/" className="btn btn-secondary" style={{ fontSize: '0.86rem' }}>
              View Full Subject Index <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: 14 }}>
            {publishedSubjects.map((subj) => {
              const isPrem = subj.accessLevel === 'premium';
              const targetHref = isPrem ? '/portal/premium/' : '/portal/free/';
              return (
                <Link
                  key={subj.id}
                  href={targetHref}
                  className="card"
                  style={{
                    padding: 16,
                    textDecoration: 'none',
                    border: isPrem ? '1px solid #fcd34d' : '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '1.35rem' }}>{subj.icon || catIcons[subj.name] || '📘'}</span>
                      <span
                        className="pill"
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: isPrem ? '#fef3c7' : '#ecfdf5',
                          color: isPrem ? '#b45309' : '#047857',
                        }}
                      >
                        {isPrem ? '🔒 PREMIUM' : 'FREE'}
                      </span>
                    </div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1rem', color: 'var(--text-strong)' }}>{subj.name}</h3>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {subj.description}
                    </p>
                  </div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--blue-accent)' }}>
                    {(subj.topics || []).length} topics →
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: TARGET EXAMS & PLATFORM ESSENTIALS */}
      <section style={{ padding: '24px 0 12px' }} aria-label="Target Competitive Exams">
        <div className="container">
          <div className="card" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <GraduationCap size={20} color="#2563eb" />
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Target Examinations Covered</h2>
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Structured practice for UPSC Civil Services, SSC CGL/CHSL, RRB Railways, IBPS/SBI Banking, State PSCs &amp; TET.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {['UPSC CSE & IAS', 'SSC CGL / CHSL', 'RRB NTPC / JE', 'IBPS / SBI PO', 'State PSC & OPSC', 'CTET / State TET'].map((ex) => (
                <span key={ex} className="pill" style={{ fontWeight: 700, background: 'var(--blue-soft)', color: 'var(--blue-accent)' }}>
                  <Target size={12} /> {ex}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE QUIZ ARENA (SCROLL DOWN) */}
      <section className="arena-section" id="quiz-arena">
        <div className="container">
          <div style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.45rem', margin: '0 0 4px' }}>Interactive MCQ Practice Arena</h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Filter by category, topic, or difficulty—solve MCQs below or launch a 1-Minute Rapid Sprint.
            </p>
          </div>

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
              🌐 All Categories ({publicPool.length})
            </button>
            {MAIN_CATEGORIES.map((cat) => {
              const catCount = publicPool.filter((q) => q.mainCategory === cat).length;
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
            <button type="button" className={`mode-btn ${mode === 'practice' ? 'active' : ''}`} onClick={() => setMode('practice')}>
              <CheckCircle2 size={16} /> Practice Mode ({publicPool.length})
            </button>
            <button type="button" className={`mode-btn ${mode === 'sprint' ? 'active' : ''}`} onClick={() => setMode('sprint')}>
              <Timer size={16} /> 1-Minute Rapid Sprint
            </button>
            <button type="button" className={`mode-btn ${mode === 'saved' ? 'active' : ''}`} onClick={() => setMode('saved')}>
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
                <select className="filter-select" value={subCategory} onChange={(e) => setSubCategory(e.target.value)} aria-label="Filter by Sub-Category">
                  <option value="All Sub-Categories">All Sub-Categories</option>
                  {availableSubCategories.map((sc) => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
                <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Filter by Difficulty">
                  <option value="All">All Difficulties</option>
                  {DIFFICULTY_LEVELS.map((d) => (
                    <option key={d} value={d}>{d} (+{DIFFICULTY_POINTS[d]} pts)</option>
                  ))}
                </select>
                <select className="filter-select" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)} aria-label="Filter by Age Group">
                  {AGE_GROUPS.map((ag) => (
                    <option key={ag} value={ag}>{ag}</option>
                  ))}
                </select>
                <select className="filter-select" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} aria-label="Filter by Education Level">
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </form>

              {currentQ ? (
                <div className="quiz-card">
                  <div className="q-progress-track" aria-hidden="true">
                    <div className="q-progress-fill" style={{ width: `${Math.round(((currentIdx + 1) / filteredQuestions.length) * 100)}%` }} />
                  </div>
                  <div className="quiz-meta">
                    <div className="quiz-badges">
                      <span className="q-pill subj">
                        {currentQ.mainCategory ? `${currentQ.mainCategory} › ${currentQ.subCategory || currentQ.subject}` : currentQ.subject}
                      </span>
                      <span className="q-pill diff">
                        {currentQ.difficulty} (+{DIFFICULTY_POINTS[currentQ.difficulty] || 10} pts)
                      </span>
                      {currentQ.educationLevel && <span className="q-pill exam">{currentQ.educationLevel}</span>}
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
                      : 'Try clearing your search or selecting "All Categories".'}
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

              {sprintActive && publicPool[sprintIdx % publicPool.length] && (
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#2563eb', marginBottom: 8 }}>
                    Sprint Question {sprintIdx + 1} of {Math.min(8, publicPool.length)}
                  </div>
                  <div className="q-text">{publicPool[sprintIdx % publicPool.length].question}</div>
                  <div className="options-grid">
                    {publicPool[sprintIdx % publicPool.length].options.map((opt, idx) => (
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
                  <h3 style={{ fontSize: '1.4rem', color: '#0f2744', marginBottom: 6 }}>
                    Sprint Complete! Score: {sprintCorrect} / {Math.min(8, publicPool.length)}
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

          {/* SECTION 6: PLATFORM FEATURES & LEVEL-UP CTA BANNER */}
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
                Practice Free or unlock Premium across UPSC, SSC, Banking, State Special GK, Teaching, Science &amp; Reasoning.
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
