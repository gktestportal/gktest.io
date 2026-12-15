'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getCurrentUserRole, getVisibleNavItems, ROLE_CHANGED_EVENT } from '@/config/navigation';

export default function Footer() {
  const [userRole, setUserRole] = useState('public');

  useEffect(() => {
    const syncRole = () => setUserRole(getCurrentUserRole());
    syncRole();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, []);

  const footerItems = useMemo(() => getVisibleNavItems('footer', userRole), [userRole]);

  return (
    <footer className="site-footer">
      <div className="container footer-flex">
        <div>
          <strong style={{ color: '#ffffff' }}>GK India Academy</strong> — Prepare Smart. Learn More. Succeed.
        </div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          {footerItems.map((item) => (
            <Link key={item.id} href={item.href}>
              {item.footerLabel || item.label}
            </Link>
          ))}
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
          <a href="/sitemap.xml">Sitemap</a>
          <a href="https://www.youtube.com/@GKIndia-Academy" target="_blank" rel="noopener noreferrer">
            YouTube
          </a>
        </div>
      </div>
    </footer>
  );
}
