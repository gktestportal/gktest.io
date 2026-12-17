import React from 'react';

export const metadata = {
  title: 'Terms of Service — GK India Academy (gktest.io)',
  description: 'Terms and conditions for using GK India Academy MCQ practice platform.',
  alternates: { canonical: 'https://gktest.io/terms/' },
};

export default function TermsPage() {
  return (
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="quiz-card">
          <h1 style={{ fontSize: '1.9rem', color: 'var(--text-strong)', marginBottom: 14 }}>Terms of Service</h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: 20 }}>Last updated: December 2026</p>
          <div style={{ display: 'grid', gap: 14, color: 'var(--text-body)', lineHeight: 1.7 }}>
            <p>
              By accessing <strong>GK India Academy</strong> (https://gktest.io), you agree to use the educational MCQs, level-up tools, and study resources for lawful personal learning and exam preparation.
            </p>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--text-strong)' }}>1. Educational Use</h2>
            <p>
              All questions, explanations, points, and badges are provided for practice and self-assessment. Automated scraping or unauthorized redistribution of site content is prohibited.
            </p>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--text-strong)' }}>2. Updates to Terms</h2>
            <p>
              We may update these terms as new features are added to GK India Academy. Continued use of the website constitutes acceptance of any updates.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
