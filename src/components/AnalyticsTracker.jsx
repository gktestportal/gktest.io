'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Shield, X } from 'lucide-react';
import {
  ensureGtagInitialized,
  getAnalyticsConsent,
  isDntEnabled,
  setAnalyticsConsent,
  trackPageView,
} from '@/lib/analyticsStore';

function NavigationListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams ? searchParams.toString() : '';

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const fullPath = searchStr ? `${pathname}?${searchStr}` : pathname;
    trackPageView(fullPath, typeof document !== 'undefined' ? document.title : '');
  }, [pathname, searchStr]);

  return null;
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    ensureGtagInitialized();
    const existingConsent = getAnalyticsConsent();
    const dnt = isDntEnabled();

    // Show consent prompt if user hasn't chosen yet (if DNT is enabled, respect opt-out silently)
    if (!existingConsent && !dnt && !pathname?.startsWith('/admin')) {
      setShowBanner(true);
    } else if (!existingConsent && dnt) {
      setAnalyticsConsent('denied');
    }

    const handleOpenConsent = () => setShowBanner(true);
    window.addEventListener('gktest:open-consent', handleOpenConsent);
    return () => window.removeEventListener('gktest:open-consent', handleOpenConsent);
  }, [pathname]);

  function handleAccept() {
    setAnalyticsConsent('granted');
    setShowBanner(false);
    if (pathname && !pathname.startsWith('/admin')) {
      const fullPath = `${window.location.pathname || '/'}${window.location.search || ''}`;
      trackPageView(fullPath, document.title, { forceGa: true });
    }
  }

  function handleDecline() {
    setAnalyticsConsent('denied');
    setShowBanner(false);
  }

  return (
    <>
      <Suspense fallback={null}>
        <NavigationListener />
      </Suspense>

      {showBanner && (
        <div className="consent-banner" role="dialog" aria-label="Privacy and Analytics Consent">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-strong)' }}>
              <Shield size={17} color="#2563eb" />
              <span>Privacy &amp; Analytics Preferences</span>
            </div>
            <button
              type="button"
              onClick={handleDecline}
              aria-label="Close consent banner"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
            >
              <X size={16} />
            </button>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-body)', margin: '8px 0 12px', lineHeight: 1.5 }}>
            GK India Academy uses Google Analytics 4 with IP anonymization to measure page views and improve study resources. Learn more in our{' '}
            <Link href="/privacy-policy/" style={{ color: 'var(--blue-accent)', textDecoration: 'underline' }}>
              Privacy Policy
            </Link>.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.82rem' }} onClick={handleAccept}>
              Accept Analytics
            </button>
            <button type="button" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.82rem' }} onClick={handleDecline}>
              Essential Only
            </button>
          </div>
        </div>
      )}
    </>
  );
}
