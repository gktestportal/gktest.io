import React from 'react';
import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';

export const metadata = {
  title: 'About Us — GK India Academy (gktest.io)',
  description:
    'Learn about GK India Academy, our mission to make General Knowledge and competitive exam preparation engaging through points, streaks, and level-up MCQ practice.',
  alternates: { canonical: 'https://gktest.io/about/' },
};

export default function AboutPage() {
  return (
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="quiz-card">
          <div className="hero-badge" style={{ marginBottom: 12 }}>
            <Sparkles size={14} />
            <span>About GK India Academy</span>
          </div>
          <h1 style={{ fontSize: '2rem', color: 'var(--text-strong)', marginBottom: 14 }}>
            Empowering Learners &amp; Aspirants Across India
          </h1>
          <p style={{ color: 'var(--text-body)', lineHeight: 1.7, marginBottom: 16 }}>
            <strong>GK India Academy</strong> (<a href="https://gktest.io" style={{ color: 'var(--blue-accent)' }}>gktest.io</a>) is an interactive General Knowledge and competitive examination practice platform built for students, school learners, graduates, engineers, medical aspirants, and government job candidates.
          </p>
          <p style={{ color: 'var(--text-body)', lineHeight: 1.7, marginBottom: 24 }}>
            We combine curated exam-oriented MCQs with gamified XP points, answer streaks, 1-Minute Rapid Sprints, and 7 progressive mastery levels so learners stay motivated every day.
          </p>

          <div className="options-grid" style={{ marginBottom: 24 }}>
            <div style={{ background: 'var(--surface-soft)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
              <BookOpen size={20} color="#2563eb" />
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-strong)', margin: '8px 0 6px' }}>Multi-Disciplinary Coverage</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                Practice across all 19 subjects, 28 Indian States &amp; 8 Union Territories, and competitive Indian exams.
              </p>
            </div>
            <div style={{ background: 'var(--surface-soft)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
              <Award size={20} color="#d97706" />
              <h2 style={{ fontSize: '1.05rem', color: 'var(--text-strong)', margin: '8px 0 6px' }}>Points &amp; Level Progression</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                Earn XP per solved MCQ, unlock achievement badges, and climb from Level 1 to Level 7 Grandmaster Aspirant.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/practice/" className="btn btn-primary">
              <CheckCircle2 size={16} /> Start Quiz
            </Link>
            <Link href="/contact/" className="btn btn-secondary">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
