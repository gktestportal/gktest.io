import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Privacy Policy — GK India Academy (gktest.io)',
  description: 'Privacy Policy for GK India Academy covering local progress storage, Google Analytics 4 consent, and email notifications.',
  alternates: { canonical: 'https://gktest.io/privacy-policy/' },
};

export default function PrivacyPolicyPage() {
  return (
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="quiz-card">
          <h1 style={{ fontSize: '1.9rem', color: 'var(--text-strong)', marginBottom: 14 }}>Privacy Policy</h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: 20 }}>Last updated: December 2026</p>
          <div style={{ display: 'grid', gap: 14, color: 'var(--text-body)', lineHeight: 1.7 }}>
            <p>
              GK India Academy (<strong>https://gktest.io</strong>) respects your privacy. Your quiz points, solved questions, streaks, and saved bookmarks are stored locally in your browser&apos;s <code>localStorage</code> so your progress persists without mandatory tracking.
            </p>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--text-strong)' }}>1. Information We Collect</h2>
            <p>
              When you voluntarily submit our Contact Us form, subscribe to alerts, or create an aspirant profile, we collect your name and email address solely to deliver requested notifications and support responses via Resend.
            </p>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--text-strong)' }}>2. Google Analytics 4, Consent &amp; Cookies</h2>
            <p>
              With your consent, we use Google Analytics 4 (<code>G-6R8N7FLQ8Z</code>) with IP anonymization enabled and Google Consent Mode v2 (<code>ad_storage</code> and personalization remain denied) to measure aggregated page views and quiz usage. We respect browser Do Not Track / Global Privacy Control signals, and you can accept or decline analytics cookies anytime using the <strong>Cookie Preferences</strong> link in the footer.
            </p>
            <h2 style={{ fontSize: '1.15rem', color: 'var(--text-strong)' }}>3. Contact</h2>
            <p>
              For privacy questions or data deletion requests, contact us via <Link href="/contact/" style={{ color: 'var(--blue-accent)' }}>our Contact page</Link>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
