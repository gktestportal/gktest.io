'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Flame, GraduationCap, Menu, Trophy, X, Zap } from 'lucide-react';
import { useQuiz } from '@/context/QuizContext';

export default function Navbar() {
  const pathname = usePathname();
  const { points, streak, levelInfo, levelUpModal, dismissLevelUp } = useQuiz();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: '/', label: 'Practice MCQs' },
    { href: '/levels/', label: 'Levels & Badges' },
    { href: '/about/', label: 'About' },
    { href: '/contact/', label: 'Contact' },
    { href: '/account/', label: 'Account' },
    { href: '/admin/', label: 'Admin' },
  ];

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
