'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Bookmark,
  Clock,
  Newspaper,
  Search,
  Target,
  Zap,
} from 'lucide-react';
import { DIFFICULTY_POINTS } from '@/data/questions';
import { INDIAN_STATES_AND_UTS, PORTAL_DIFFICULTIES } from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { fetchPortalResources } from '@/lib/portalStore';

export default function PracticeHubPage() {
  const {
    allQuestions,
    publishedSubjects,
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

  const [activeTab, setActiveTab] = useState('practice'); // 'practice' | 'subjects' | 'mocks' | 'materials' | 'progress'
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [topicFilter, setTopicFilter] = useState('All Topics');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [resources, setResources] = useState({ materials: [], mockTests: [] });

  // Timed Mock Test state
  const [runningMock, setRunningMock] = useState(null);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockAnswers, setMockAnswers] = useState({});
  const [mockFinished, setMockFinished] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sub = params.get('subject');
      if (sub) setSubjectFilter(sub);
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

  const selectedSubjectObj = useMemo(
    () => publishedSubjects.find((s) => s.name === subjectFilter) || null,
    [publishedSubjects, subjectFilter]
  );

  const topicsForSelected = useMemo(() => {
    if (!selectedSubjectObj) return [];
    return selectedSubjectObj.topics || [];
  }, [selectedSubjectObj]);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (subjectFilter !== 'All Subjects' && q.mainCategory !== subjectFilter && q.subject !== subjectFilter) return false;
      if (topicFilter !== 'All Topics' && q.subCategory !== topicFilter && q.subject !== topicFilter) return false;
      if (stateFilter !== 'All States & UTs') {
        const blob = `${q.stateTag || ''} ${q.subCategory || ''} ${q.question || ''}`.toLowerCase();
        if (!blob.includes(stateFilter.split(' ')[0].toLowerCase())) return false;
      }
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
  }, [allQuestions, subjectFilter, topicFilter, stateFilter, difficultyFilter, searchQuery]);

  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setFeedback(null);
  }, [subjectFilter, topicFilter, stateFilter, difficultyFilter, searchQuery]);

  const activeQ = filteredQuestions[currentIdx] || null;
  const accuracy = solvedIds.length > 0 ? Math.round((correctIds.length / solvedIds.length) * 100) : 0;

  function handleSelectAnswer(optIndex) {
    if (!activeQ || selectedOpt !== null) return;
    setSelectedOpt(optIndex);
    const res = answerQuestion(activeQ, optIndex);
    setFeedback(res);
  }

  function startMock(mockObj) {
    const mockQs = allQuestions.filter((q) => mockObj.questionIds.includes(q.id));
    const list = mockQs.length > 0 ? mockQs : allQuestions.slice(0, 10);
    setRunningMock({ ...mockObj, questions: list });
    setMockIdx(0);
    setMockAnswers({});
    setMockFinished(false);
  }

  function selectSubjectAndPractice(subjName, topicName = 'All Topics') {
    setSubjectFilter(subjName);
    setTopicFilter(topicName);
    setActiveTab('practice');
  }

  return (
    <div style={{ paddingBottom: 60 }}>
      <section className="hero-band" style={{ padding: '36px 0 30px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
            <div>
              <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.3rem)', margin: '0 0 8px', color: '#ffffff' }}>
                Practice, Mock Tests &amp; Study Hub
              </h1>
              <p style={{ margin: 0, color: '#cbd5e1', maxWidth: 640 }}>
                Full open access to all {publishedSubjects.length} subjects, MCQs, timed mock exams, and revision notes.
              </p>
            </div>
            <Link href="/account/" className="btn btn-gold">
              {accessContext.authenticated ? accessContext.student?.name || 'My Account' : 'Sign In'}
            </Link>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: 26 }}>
        <div className="card" style={{ padding: 12, marginBottom: 20, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { id: 'practice', label: `Practice (${allQuestions.length})`, icon: Zap },
            { id: 'subjects', label: `Subjects (${publishedSubjects.length})`, icon: BookOpen },
            { id: 'mocks', label: `Mock Tests (${resources.mockTests.length})`, icon: Clock },
            { id: 'materials', label: `Study Notes (${resources.materials.length})`, icon: Newspaper },
            { id: 'progress', label: `Saved (${bookmarkedIds.length})`, icon: Target },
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

        {/* Complete Subject Ribbon */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 18 }}>
          <button
            type="button"
            className={subjectFilter === 'All Subjects' ? 'btn btn-primary' : 'btn btn-secondary'}
            style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}
            onClick={() => selectSubjectAndPractice('All Subjects')}
          >
            All Subjects
          </button>
          {publishedSubjects.map((s) => (
            <button
              key={s.id}
              type="button"
              className={subjectFilter === s.name ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => selectSubjectAndPractice(s.name)}
            >
              <span>{s.icon} {s.name}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: PRACTICE */}
        {activeTab === 'practice' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }}>
            <div className="card" style={{ gridColumn: 'span 2', padding: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, marginBottom: 16 }}>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: 10, top: 12, color: '#64748b' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 32 }}
                    placeholder="Search MCQs..."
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
                  <option value="All Subjects">All {publishedSubjects.length} Subjects</option>
                  {publishedSubjects.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                <select className="select" value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)}>
                  <option value="All Topics">All Topics</option>
                  {topicsForSelected.map((t) => {
                    const name = typeof t === 'string' ? t : t.name;
                    return (
                      <option key={name} value={name}>{name}</option>
                    );
                  })}
                </select>
                {subjectFilter === 'State Special GK' && (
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

              {topicsForSelected.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                  {topicsForSelected.map((t) => {
                    const tName = typeof t === 'string' ? t : t.name;
                    const isActive = topicFilter === tName;
                    return (
                      <button
                        key={tName}
                        type="button"
                        onClick={() => setTopicFilter(isActive ? 'All Topics' : tName)}
                        className="pill"
                        style={{
                          cursor: 'pointer',
                          border: isActive ? '1.5px solid #2563eb' : '1px solid var(--border)',
                          background: isActive ? '#eff6ff' : 'var(--surface)',
                          color: 'var(--text-primary)',
                          fontWeight: 600,
                        }}
                      >
                        {tName}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeQ ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                      {bookmarkedIds.includes(activeQ.id) ? 'Saved' : 'Save'}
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
                          : 'Incorrect — Review Explanation:'}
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
                      Next
                    </button>
                  </div>
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No MCQs match this filter. Try another subject or clear your search.</p>
              )}
            </div>

            <div className="card" style={{ padding: 20, alignSelf: 'start' }}>
              <h4 style={{ margin: '0 0 10px' }}>Your Progress</h4>
              <div style={{ display: 'grid', gap: 8, fontSize: '0.9rem' }}>
                <div>Rank: <strong>{levelInfo.current.badge} {levelInfo.current.title}</strong></div>
                <div>Points: <strong>{points} XP</strong></div>
                <div>Solved: <strong>{solvedIds.length}</strong> ({accuracy}% accuracy)</div>
                <div>Streak: <strong>{streak}</strong></div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SUBJECTS */}
        {activeTab === 'subjects' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
            {publishedSubjects.map((subj) => {
              const qCount = allQuestions.filter((q) => q.mainCategory === subj.name).length;
              return (
                <div
                  key={subj.id}
                  className="card"
                  style={{
                    padding: 20,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>{subj.icon}</div>
                    <h3 style={{ margin: '0 0 6px' }}>{subj.name}</h3>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                      {subj.description}
                    </p>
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
                  <button type="button" className="btn btn-primary" onClick={() => selectSubjectAndPractice(subj.name)}>
                    <Zap size={14} /> Practice ({qCount})
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: MOCK TESTS */}
        {activeTab === 'mocks' && (
          <div className="card" style={{ padding: 24 }}>
            {!runningMock ? (
              <div>
                <h2 style={{ margin: '0 0 14px' }}>Timed Mock Tests</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
                  {resources.mockTests.map((m) => (
                    <div key={m.id} className="card" style={{ padding: 18, border: '1px solid var(--border)' }}>
                      <span className="pill" style={{ marginBottom: 8 }}>{m.yearLabel || 'Mock Test'}</span>
                      <h3 style={{ margin: '6px 0' }}>{m.title}</h3>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        Subject: {m.subject} • Duration: {m.durationMinutes} min
                      </p>
                      <button type="button" className="btn btn-primary" onClick={() => startMock(m)}>
                        Start Mock
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : mockFinished ? (
              <div>
                <h3>Completed: {runningMock.title}</h3>
                <p>
                  Score:{' '}
                  <strong>
                    {runningMock.questions.filter((q, idx) => mockAnswers[idx] === q.correctIndex).length} / {runningMock.questions.length}
                  </strong>
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setRunningMock(null)}>
                  All Mocks
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                  <strong>{runningMock.title}</strong>
                  <span>Q {mockIdx + 1} / {runningMock.questions.length}</span>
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
                      Finish
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: STUDY NOTES */}
        {activeTab === 'materials' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            {resources.materials.map((m) => (
              <div key={m.id} className="card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <span className="pill">{m.subject}</span>
                </div>
                <h3 style={{ margin: '0 0 8px' }}>{m.title}</h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{m.content}</p>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: SAVED & PROGRESS */}
        {activeTab === 'progress' && (
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 14px' }}>Saved MCQs &amp; Performance</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 22 }}>
              <div className="card" style={{ padding: 14 }}><div>Total Solved</div><strong style={{ fontSize: '1.4rem' }}>{solvedIds.length}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Correct</div><strong style={{ fontSize: '1.4rem', color: '#10b981' }}>{correctIds.length}</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Accuracy</div><strong style={{ fontSize: '1.4rem' }}>{accuracy}%</strong></div>
              <div className="card" style={{ padding: 14 }}><div>Saved</div><strong style={{ fontSize: '1.4rem' }}>{bookmarkedIds.length}</strong></div>
            </div>
            {allQuestions.filter((q) => bookmarkedIds.includes(q.id)).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No saved questions yet. Click &ldquo;Save&rdquo; while practising.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {allQuestions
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
      </div>
    </div>
  );
}
