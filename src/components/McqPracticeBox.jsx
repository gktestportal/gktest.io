'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, CheckCircle2 } from 'lucide-react';
import { DIFFICULTY_POINTS } from '@/data/questions';
import { useQuiz } from '@/context/QuizContext';

export default function McqPracticeBox({ question }) {
  const { bookmarkedIds, toggleBookmark, answerQuestion, streak } = useQuiz();
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const keys = ['A', 'B', 'C', 'D'];

  function handlePick(idx) {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const res = answerQuestion(question, idx);
    setFeedback(res);
  }

  return (
    <div className="quiz-card">
      <div className="quiz-meta">
        <div className="quiz-badges">
          <span className="q-pill subj">
            {question.mainCategory} › {question.subCategory || question.subject}
          </span>
          <span className="q-pill diff">
            {question.difficulty} (+{DIFFICULTY_POINTS[question.difficulty] || 10} pts)
          </span>
          {question.exam && <span className="q-pill exam">{question.exam}</span>}
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ padding: '6px 12px', fontSize: '0.82rem' }}
          onClick={() => toggleBookmark(question.id)}
        >
          <Bookmark
            size={15}
            fill={bookmarkedIds.includes(question.id) ? '#f59e0b' : 'none'}
            color={bookmarkedIds.includes(question.id) ? '#d97706' : 'currentColor'}
          />
          <span>{bookmarkedIds.includes(question.id) ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <h1 className="q-text" style={{ marginBottom: 20 }}>
        {question.question}
      </h1>

      <div className="options-grid">
        {question.options.map((opt, idx) => {
          let cls = 'opt-btn';
          if (selectedOpt !== null) {
            if (idx === question.correctIndex) cls += ' correct';
            else if (idx === selectedOpt) cls += ' wrong';
          }
          return (
            <button
              key={idx}
              type="button"
              className={cls}
              disabled={selectedOpt !== null}
              onClick={() => handlePick(idx)}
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
              : `Incorrect — Correct Answer is ${keys[question.correctIndex]}.`}
          </div>
          <div>{question.explanation}</div>
        </div>
      )}

      <div className="quiz-footer">
        <Link href="/subjects/" className="btn btn-secondary">
          <ArrowLeft size={16} /> All Subjects
        </Link>
        <Link href="/" className="btn btn-primary">
          <CheckCircle2 size={16} /> Practice More MCQs
        </Link>
      </div>
    </div>
  );
}
