'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, FilePlus2, Sparkles, Trash2, Zap } from 'lucide-react';
import {
  AGE_GROUPS,
  CATEGORY_TREE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_POINTS,
  EDUCATION_LEVELS,
  MAIN_CATEGORIES,
} from '@/data/questions';
import { useQuiz } from '@/context/QuizContext';

export default function SubmitQuestionPage() {
  const { customQuestions, addCustomQuestion, deleteCustomQuestion } = useQuiz();

  const [mainCategory, setMainCategory] = useState(MAIN_CATEGORIES[0]);
  const [subCategory, setSubCategory] = useState(CATEGORY_TREE[MAIN_CATEGORIES[0]][0]);
  const [customSubTopic, setCustomSubTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [ageGroup, setAgeGroup] = useState('All Ages');
  const [educationLevel, setEducationLevel] = useState('Competitive Exams');
  const [contributorName, setContributorName] = useState('');
  const [examTag, setExamTag] = useState('Community GK');

  const [question, setQuestion] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const communityList = customQuestions.filter((q) => q.source === 'community');

  function handleMainCatChange(val) {
    setMainCategory(val);
    const subs = CATEGORY_TREE[val] || [];
    setSubCategory(subs[0] || val);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return;

    const finalSub = customSubTopic.trim() || subCategory;
    addCustomQuestion({
      source: 'community',
      submittedBy: contributorName.trim() || 'Community Aspirant',
      mainCategory,
      subCategory: finalSub,
      subject: finalSub,
      difficulty,
      ageGroup,
      educationLevel,
      exam: examTag.trim() || finalSub,
      question: question.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex: Number(correctIndex),
      explanation: explanation.trim() || `Contributed by ${contributorName.trim() || 'a GK India Academy learner'}.`,
    });

    setQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setCustomSubTopic('');
    setSuccessMsg(`Your MCQ under "${mainCategory} › ${finalSub}" is now live in the Quiz Arena!`);
    setTimeout(() => setSuccessMsg(''), 5000);
  }

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 900 }}>
        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <div className="hero-badge" style={{ marginBottom: 12 }}>
            <Sparkles size={14} />
            <span>Free Community Contribution • Open to All Learners</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 10 }}>
            <h1 style={{ fontSize: '1.85rem', color: '#0f2744', display: 'flex', alignItems: 'center', gap: 10 }}>
              <FilePlus2 size={24} color="#1d4ed8" /> Add a Free GK MCQ Entry
            </h1>
            <Link href="/" className="btn btn-secondary" style={{ fontSize: '0.85rem', padding: '8px 14px' }}>
              <Zap size={15} /> Go to Quiz Arena
            </Link>
          </div>
          <p style={{ color: '#475569', marginBottom: 20 }}>
            Students, educators, and exam aspirants can contribute Multiple Choice Questions for free across Mathematics, Science, History, Engineering, AI, India, Geography, Politics, and General Knowledge.
          </p>

          {successMsg && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: 12, borderRadius: 10, marginBottom: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} /> {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>Main Category *</span>
                <select className="filter-select" value={mainCategory} onChange={(e) => handleMainCatChange(e.target.value)}>
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Sub-Category *</span>
                <select className="filter-select" value={subCategory} onChange={(e) => setSubCategory(e.target.value)}>
                  {(CATEGORY_TREE[mainCategory] || []).map((sc) => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Custom Topic (Optional)</span>
                <input
                  className="filter-input"
                  placeholder="e.g. Trigonometry, Quantum Physics"
                  value={customSubTopic}
                  onChange={(e) => setCustomSubTopic(e.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Difficulty *</span>
                <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  {DIFFICULTY_LEVELS.map((d) => (
                    <option key={d} value={d}>{d} (+{DIFFICULTY_POINTS[d]} pts)</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Target Age Group</span>
                <select className="filter-select" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)}>
                  {AGE_GROUPS.map((ag) => (
                    <option key={ag} value={ag}>{ag}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Education Level</span>
                <select className="filter-select" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)}>
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Your Name (Optional)</span>
                <input
                  className="filter-input"
                  placeholder="e.g. Aarav / Educator"
                  value={contributorName}
                  onChange={(e) => setContributorName(e.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Exam / Tag</span>
                <input
                  className="filter-input"
                  placeholder="e.g. SSC / UPSC / School"
                  value={examTag}
                  onChange={(e) => setExamTag(e.target.value)}
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Question Text *</span>
              <textarea
                className="filter-input"
                rows={3}
                placeholder="Write a clear, factual Multiple Choice Question..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
                style={{ fontFamily: 'inherit', resize: 'vertical' }}
              />
            </label>

            <div className="options-grid">
              <input className="filter-input" placeholder="Option A *" value={optA} onChange={(e) => setOptA(e.target.value)} required />
              <input className="filter-input" placeholder="Option B *" value={optB} onChange={(e) => setOptB(e.target.value)} required />
              <input className="filter-input" placeholder="Option C *" value={optC} onChange={(e) => setOptC(e.target.value)} required />
              <input className="filter-input" placeholder="Option D *" value={optD} onChange={(e) => setOptD(e.target.value)} required />
            </div>

            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <select className="filter-select" value={correctIndex} onChange={(e) => setCorrectIndex(e.target.value)}>
                <option value={0}>Correct Answer: Option A</option>
                <option value={1}>Correct Answer: Option B</option>
                <option value={2}>Correct Answer: Option C</option>
                <option value={3}>Correct Answer: Option D</option>
              </select>
              <input
                className="filter-input"
                placeholder="Explanation (Why is this answer correct?)"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <FilePlus2 size={16} /> Publish Free Entry
              </button>
            </div>
          </form>
        </div>

        {communityList.length > 0 && (
          <div className="quiz-card">
            <h2 style={{ fontSize: '1.15rem', color: '#0f2744', marginBottom: 12 }}>
              Your Contributed Free Entries ({communityList.length})
            </h2>
            {communityList.map((q) => (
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
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 3 }}>
                    {q.mainCategory} › {q.subCategory} • {q.difficulty} • By: {q.submittedBy || 'Community'}
                  </div>
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => deleteCustomQuestion(q.id)} aria-label="Remove entry">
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
