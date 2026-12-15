'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, CheckCircle2, Flame, GraduationCap, Menu, Moon, Sun, Trophy, X, Zap } from 'lucide-react';
import { useQuiz } from '@/context/QuizContext';
import { sendResendEmail } from '@/lib/resendEmail';
import { subscribeWelcomeTemplate } from '@/lib/emailTemplates';

const THEME_KEY = 'gk_india_academy_theme_v1';

export default function Navbar() {
  const pathname = usePathname();
  const { points, streak, levelInfo, levelUpModal, dismissLevelUp } = useQuiz();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState('light'); // 'light' | 'dark'
  const [subOpen, setSubOpen] = useState(false);
  const [subEmail, setSubEmail] = useState('');
  const [subLoading, setSubLoading] = useState(false);
  const [subMsg, setSubMsg] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      const initial = saved === 'dark' ? 'dark' : 'light';
      setTheme(initial);
      document.documentElement.setAttribute('data-theme', initial);
    } catch (_) {}
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
      document.documentElement.setAttribute('data-theme', next);
    } catch (_) {}
  }

  const navItems = [
    { href: '/', label: 'Practice MCQs' },
    { href: '/levels/', label: 'Levels & Badges' },
    { href: '/about/', label: 'About' },
    { href: '/contact/', label: 'Contact' },
    { href: '/account/', label: 'Account' },
  ];

  async function handleQuickSubscribe(e) {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubLoading(true);
    setSubMsg(null);
    try {
      const tpl = subscribeWelcomeTemplate({ email: subEmail.trim() });
      await sendResendEmail({
        to: subEmail.trim(),
        subject: tpl.subject,
        html: tpl.html,
      });
      setSubMsg({ ok: true, text: `Subscribed ${subEmail.trim()}! Welcome email sent.` });
      setSubEmail('');
    } catch (err) {
      setSubMsg({ ok: false, text: err.message });
    } finally {
      setSubLoading(false);
    }
  }

  return (
    <>
      <header className="site-nav">
        <div className="container nav-inner">
          <Link href="/" className="brand-wrap" aria-label="GK India Academy Home">
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #0f2744, #1d4ed8)',
                color: '#fbbf24',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <GraduationCap size={22} />
            </span>
            <div>
              <span className="brand-title">GK INDIA ACADEMY</span>
              <span className="brand-tag">Prepare Smart. Learn More. Succeed.</span>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Main Navigation">
            {navItems.map((item) => {
              const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href.replace(/\/$/, '')));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${active ? 'active' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="nav-hud">
            <Link href="/levels/" className="hud-pill level" title="Current Level">
              <Trophy size={14} color="#fbbf24" />
              <span>Lv.{levelInfo.current.level}</span>
            </Link>
            <span className="hud-pill points" title="Total Points">
              <Zap size={14} />
              <span>{points} pts</span>
            </span>
            <span className="hud-pill streak" title="Current Streak">
              <Flame size={14} />
              <span>{streak}</span>
            </span>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
            >
              {theme === 'dark' ? <Sun size={14} color="#fbbf24" /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Day' : 'Night'}</span>
            </button>
            <button
              type="button"
              className="subscribe-nav-btn"
              onClick={() => {
                setSubMsg(null);
                setSubOpen(true);
              }}
              aria-label="Subscribe to GK Alerts"
            >
              <Bell size={14} />
              <span>Subscribe</span>
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className="mobile-drawer"
            style={{
              background: '#ffffff',
              borderTop: '1px solid #e2e8f0',
              padding: '12px 20px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                onClick={() => setMenuOpen(false)}
                style={{ padding: '6px 0' }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {subOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Subscribe to GK India Academy">
          <div className="modal-card" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.3rem', color: '#0f2744', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={20} color="#d97706" /> Daily GK &amp; Exam Alerts
              </h2>
              <button
                type="button"
                onClick={() => setSubOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                aria-label="Close Subscribe Modal"
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: 16 }}>
              Get curated General Knowledge MCQs, Mathematics challenges, and exam notifications right in your inbox.
            </p>
            {subMsg && (
              <div
                style={{
                  background: subMsg.ok ? '#ecfdf5' : '#fef2f2',
                  color: subMsg.ok ? '#065f46' : '#991b1b',
                  padding: 10,
                  borderRadius: 8,
                  marginBottom: 12,
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                {subMsg.text}
              </div>
            )}
            <form onSubmit={handleQuickSubscribe} style={{ display: 'grid', gap: 10 }}>
              <input
                type="email"
                className="filter-input"
                placeholder="Enter your email address *"
                value={subEmail}
                onChange={(e) => setSubEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-gold" disabled={subLoading}>
                <CheckCircle2 size={16} /> {subLoading ? 'Subscribing...' : 'Subscribe Free'}
              </button>
            </form>
          </div>
        </div>
      )}

      {levelUpModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div style={{ fontSize: '3.2rem', marginBottom: 8 }}>{levelUpModal.badge}</div>
            <div
              style={{
                display: 'inline-block',
                background: '#fef3c7',
                color: '#92400e',
                fontWeight: 800,
                fontSize: '0.78rem',
                padding: '4px 12px',
                borderRadius: 9999,
                marginBottom: 10,
              }}
            >
              LEVEL UP UNLOCKED!
            </div>
            <h2 style={{ fontSize: '1.6rem', color: '#0f2744', marginBottom: 8 }}>
              Level {levelUpModal.level}: {levelUpModal.title}
            </h2>
            <p style={{ color: '#475569', fontSize: '0.95rem', marginBottom: 22 }}>
              Awesome progress! Keep solving MCQs and maintain your streak to reach the top rank.
            </p>
            <button type="button" className="btn btn-gold" onClick={dismissLevelUp} style={{ width: '100%' }}>
              Keep Solving &amp; Earning Points
            </button>
          </div>
        </div>
      )}
    </>
  );
}
