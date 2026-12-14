'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getGa4Config, trackPageView } from '@/lib/analyticsStore';

export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const cfg = getGa4Config();
    if (cfg.measurementId && typeof window !== 'undefined' && !window.__gktestGaLoaded) {
      window.__gktestGaLoaded = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', cfg.measurementId, { send_page_view: false });

      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.measurementId)}`;
      document.head.appendChild(script);
    }
  }, []);

  useEffect(() => {
    if (!pathname) return;
    // Skip tracking admin console views as public student/traffic views unless desired? Track page path clearly
    if (pathname.startsWith('/admin')) return;
    trackPageView(pathname, document.title);
  }, [pathname]);

  return null;
}
