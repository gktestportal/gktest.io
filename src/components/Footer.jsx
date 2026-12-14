import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-flex">
        <div>
          <strong style={{ color: '#ffffff' }}>GK India Academy</strong> — Prepare Smart. Learn More. Succeed.
        </div>
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          <Link href="/">Practice MCQs</Link>
          <Link href="/levels/">Levels &amp; Badges</Link>
          <a href="https://www.youtube.com/@GKIndia-Academy" target="_blank" rel="noopener noreferrer">
            YouTube Channel
          </a>
        </div>
      </div>
    </footer>
  );
}
