'use client';

import React from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, Lock, RotateCcw, Trophy } from 'lucide-react';
import { BADGES, LEVELS } from '@/data/questions';
import { useQuiz } from '@/context/QuizContext';

export default function LevelsPage() {
  const { points, solvedIds, bestStreak, levelInfo, resetProgress } = useQuiz();
  const stateSnapshot = { points, solvedIds, bestStreak };

  return (
    <section style={{ padding: '40px 0 72px' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: '2rem', color: 'var(--text-strong)', marginBottom: 6 }}>
              Levels &amp; Achievements
            </h1>
            <p style={{ color: 'var(--muted)' }}>
              Solve GK MCQs, keep your streak alive, and climb from Level 1 to Level 7 (Grandmaster Aspirant).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link href="/practice/" className="btn btn-primary">
              Start Quiz
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (confirm('Reset your local points and level progress?')) resetProgress();
              }}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>

        {/* Levels Roadmap */}
        <h2 style={{ fontSize: '1.3rem', color: 'var(--text-strong)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Trophy size={20} color="#f59e0b" /> Level Progression (1 → 7)
        </h2>
        <div className="levels-grid" style={{ marginBottom: 40 }}>
          {LEVELS.map((lv) => {
            const unlocked = points >= lv.minPoints;
            const isCurrent = levelInfo.current.level === lv.level;
            return (
              <div
                key={lv.level}
                className={`level-tile ${unlocked ? 'unlocked' : ''} ${isCurrent ? 'current' : ''}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: '1.8rem' }}>{lv.badge}</span>
                  {unlocked ? (
                    <span className="q-pill subj" style={{ background: '#ecfdf5', color: '#059669' }}>
                      <CheckCircle2 size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {isCurrent ? 'Current Level' : 'Unlocked'}
                    </span>
                  ) : (
                    <span className="q-pill exam">
                      <Lock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {lv.minPoints} pts
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text-strong)', marginBottom: 4 }}>
                  Level {lv.level}: {lv.title}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  Requires {lv.minPoints} XP points
                </p>
              </div>
            );
          })}
        </div>

        {/* Badges */}
        <h2 style={{ fontSize: '1.3rem', color: 'var(--text-strong)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={20} color="#2563eb" /> Achievement Badges
        </h2>
        <div className="levels-grid">
          {BADGES.map((b) => {
            const earned = b.check(stateSnapshot);
            return (
              <div
                key={b.id}
                className={`level-tile ${earned ? 'unlocked' : ''}`}
                style={{ opacity: earned ? 1 : 0.6 }}
              >
                <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>{b.icon}</div>
                <h3 style={{ fontSize: '1.05rem', color: 'var(--text-strong)', marginBottom: 4 }}>{b.title}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 8 }}>{b.desc}</p>
                <span className="q-pill" style={{ background: earned ? '#fef3c7' : 'var(--surface-soft)', color: earned ? '#92400e' : 'var(--muted)' }}>
                  {earned ? 'Earned' : 'Locked'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
