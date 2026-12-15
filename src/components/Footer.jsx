'use client';

import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-flex">
        <div>
          <strong style={{ color: '#ffffff' }}>GK India Academy</strong> — Prepare Smart. Learn More. Succeed.
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/">Practice MCQs</Link>
          <Link href="/subjects/">Subjects</Link>
          <Link href="/levels/">Levels</Link>
          <Link href="/about/">About Us</Link>
          <Link href="/contact/">Contact Us</Link>
          <Link href="/account/">Account</Link>
          <Link href="/privacy-policy/">Privacy Policy</Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('gktest:open-consent'))}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'inherit',
              font: 'inherit',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Cookie Preferences
          </button>
          <Link href="/terms/">Terms</Link>
          <Link href="/disclaimer/">Disclaimer</Link>
          <Link href="/admin/">Admin</Link>
          <a href="/sitemap.xml">Sitemap</a>
          <a href="https://www.youtube.com/@GKIndia-Academy" target="_blank" rel="noopener noreferrer">
            YouTube
          </a>
        </div>
      </div>
    </footer>
  );
}
