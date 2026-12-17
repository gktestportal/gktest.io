import React from 'react';

export const metadata = {
  title: 'Disclaimer — GK India Academy (gktest.io)',
  description: 'Educational disclaimer for GK India Academy MCQs and exam preparation resources.',
  alternates: { canonical: 'https://gktest.io/disclaimer/' },
};

export default function DisclaimerPage() {
  return (
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="quiz-card">
          <h1 style={{ fontSize: '1.9rem', color: 'var(--text-strong)', marginBottom: 14 }}>Educational Disclaimer</h1>
          <div style={{ display: 'grid', gap: 14, color: 'var(--text-body)', lineHeight: 1.7 }}>
            <p>
              GK India Academy (<strong>https://gktest.io</strong>) is an independent educational and General Knowledge practice platform and is not affiliated with UPSC, SSC, RRB, IBPS, or any government body.
            </p>
            <p>
              While every effort is made to ensure accuracy of curated and AI-assisted MCQs, candidates should always verify official examination notifications, syllabi, and answer keys on the respective government portal.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
