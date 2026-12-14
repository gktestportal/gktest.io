'use client';

import React, { useState } from 'react';
import { Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { SUBJECTS } from '@/data/questions';
import { useQuiz } from '@/context/QuizContext';

export default function AdminPage() {
  const { allQuestions, customQuestions, addCustomQuestion, deleteCustomQuestion } = useQuiz();
  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [subject, setSubject] = useState('Indian Polity');
  const [difficulty, setDifficulty] = useState('Medium');
  const [exam, setExam] = useState('UPSC / SSC');
  const [question, setQuestion] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  function handleLogin(e) {
    e.preventDefault();
    if (email.trim().toLowerCase() === 'urmilasamal100@gmail.com' && password === 'palai123') {
      setAuthed(true);
      setError('');
    } else {
      setError('Invalid administrator email or password.');
    }
  }

  function handleAddQuestion(e) {
    e.preventDefault();
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return;
    addCustomQuestion({
      subject,
      difficulty,
      exam: exam.trim() || 'All Exams',
      question: question.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex: Number(correctIndex),
      explanation: explanation.trim() || 'Verified GK India Academy answer.',
    });
    setQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setSavedMsg('Question added to the Quiz Arena!');
    setTimeout(() => setSavedMsg(''), 3000);
  }

  if (!authed) {
    return (
      <section style={{ padding: '60px 20px' }}>
        <div className="quiz-card" style={{ maxWidth: 440, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Lock size={22} color="#1d4ed8" />
            <h1 style={{ fontSize: '1.4rem', color: '#0f2744' }}>Admin Question Manager</h1>
          </div>
          {error && (
            <div style={{ background: '#fef2f2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 14, fontSize: '0.88rem' }}>
              {error}
            </div>
          )}
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="email"
              className="filter-input"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              className="filter-input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">
              Sign In
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section style={{ padding: '40px 0 72px' }}>
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} color="#059669" />
            <h1 style={{ fontSize: '1.7rem', color: '#0f2744' }}>
              GK India Academy — Question Bank ({allQuestions.length} MCQs)
            </h1>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setAuthed(false)}>
            Lock Admin
          </button>
        </div>

        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: '1.15rem', color: '#0f2744', marginBottom: 14 }}>Add New MCQ</h2>
          {savedMsg && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: 10, borderRadius: 8, marginBottom: 14, fontWeight: 700 }}>
              {savedMsg}
            </div>
          )}
          <form onSubmit={handleAddQuestion} style={{ display: 'grid', gap: 12 }}>
            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <select className="filter-select" value={subject} onChange={(e) => setSubject(e.target.value)}>
                {SUBJECTS.filter((s) => s !== 'All Subjects').map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option value="Easy">Easy (+10 pts)</option>
                <option value="Medium">Medium (+15 pts)</option>
                <option value="Hard">Hard (+25 pts)</option>
              </select>
              <input className="filter-input" placeholder="Exam Tag (e.g. UPSC / SSC)" value={exam} onChange={(e) => setExam(e.target.value)} />
            </div>
            <input className="filter-input" placeholder="Question text *" value={question} onChange={(e) => setQuestion(e.target.value)} required />
            <div className="options-grid">
              <input className="filter-input" placeholder="Option A *" value={optA} onChange={(e) => setOptA(e.target.value)} required />
              <input className="filter-input" placeholder="Option B *" value={optB} onChange={(e) => setOptB(e.target.value)} required />
              <input className="filter-input" placeholder="Option C *" value={optC} onChange={(e) => setOptC(e.target.value)} required />
              <input className="filter-input" placeholder="Option D *" value={optD} onChange={(e) => setOptD(e.target.value)} required />
            </div>
            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <select className="filter-select" value={correctIndex} onChange={(e) => setCorrectIndex(e.target.value)}>
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input className="filter-input" placeholder="Explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Add MCQ
              </button>
            </div>
          </form>
        </div>

        {customQuestions.length > 0 && (
          <div className="quiz-card">
            <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>
              Your Added Questions ({customQuestions.length})
            </h2>
            {customQuestions.map((q) => (
              <div
                key={q.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <div>
                  <strong style={{ color: '#0f2744' }}>{q.question}</strong>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {q.subject} • {q.difficulty}
                  </div>
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => deleteCustomQuestion(q.id)}>
                  <Trash2 size={15} color="#ef4444" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
