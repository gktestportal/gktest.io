'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, BookOpen, CheckCircle2, ChevronDown, Flame, GraduationCap, Menu, Moon, Search, ShieldCheck, Sun, Trophy, X, Zap } from 'lucide-react';
import { useQuiz } from '@/context/QuizContext';
import {
  ADMIN_TAB_EVENT,
  getCurrentUserRole,
  getTopAdminButtons,
  getTopNavLinks,
  getTopUtilityButtons,
  ROLE_CHANGED_EVENT,
} from '@/config/navigation';
import { sendResendEmail } from '@/lib/resendEmail';
import { subscribeWelcomeTemplate } from '@/lib/emailTemplates';

const THEME_KEY = 'gk_india_academy_theme_v1';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { allQuestions, publishedSubjects, points, streak, levelInfo, levelUpModal, dismissLevelUp } = useQuiz();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState('public');
  const [theme, setTheme] = useState('light'); // 'light' | 'dark'
  const [subOpen, setSubOpen] = useState(false);
  const [subEmail, setSubEmail] = useState('');
  const [subLoading, setSubLoading] = useState(false);
  const [subMsg, setSubMsg] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [openDropdown, setOpenDropdown] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      const initial = saved === 'dark' ? 'dark' : 'light';
      setTheme(initial);
      document.documentElement.setAttribute('data-theme', initial);
    } catch (_) {}

    const syncRole = () => setUserRole(getCurrentUserRole());
    syncRole();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, []);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
      document.documentElement.setAttribute('data-theme', next);
    } catch (_) {}
  }

  const navItems = useMemo(() => getTopNavLinks(userRole), [userRole]);
  const utilityButtons = useMemo(() => getTopUtilityButtons(userRole), [userRole]);
  const adminHeaderButtons = useMemo(() => getTopAdminButtons(userRole), [userRole]);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    const matchedSubjects = [];
    const matchedTopics = [];
    publishedSubjects.forEach((subj) => {
      const cat = subj.name;
      if (!q || cat.toLowerCase().includes(q)) {
        matchedSubjects.push(cat);
      }
      (subj.topics || []).forEach((t) => {
        const sub = typeof t === 'string' ? t : t.name;
        if (!q || sub.toLowerCase().includes(q) || cat.toLowerCase().includes(q)) {
          matchedTopics.push({ cat, sub });
        }
      });
    });

    const matchedMcqs = q
      ? allQuestions
          .filter((item) => {
            const blob = `${item.question} ${item.mainCategory} ${item.subCategory} ${item.subject} ${item.explanation || ''} ${item.exam || ''} ${item.stateTag || ''}`.toLowerCase();
            return blob.includes(q);
          })
          .slice(0, 8)
      : allQuestions.slice(0, 4);

    return {
      subjects: matchedSubjects.slice(0, 8),
      topics: matchedTopics.slice(0, 10),
      mcqs: matchedMcqs,
    };
  }, [globalQuery, allQuestions, publishedSubjects]);

  function handleSearchNavigate(url) {
    setSearchOpen(false);
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent(ADMIN_TAB_EVENT, { detail: { forcePractice: true } }));
    router.push(url);
  }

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
              const hasChildren = Array.isArray(item.children) && item.children.length > 0;
              const cleanHref = item.href.split('?')[0].split('#')[0];
              const active =
                pathname === cleanHref ||
                (cleanHref !== '/' && pathname?.startsWith(cleanHref.replace(/\/$/, ''))) ||
                (hasChildren && item.children.some((c) => pathname?.startsWith(c.href.replace(/\/$/, '')) && c.href !== '/'));

              if (hasChildren) {
                const isOpen = openDropdown === item.id;
                return (
                  <div
                    key={item.id}
                    className="nav-dropdown-wrap"
                    onMouseEnter={() => setOpenDropdown(item.id)}
                    onMouseLeave={() => setOpenDropdown('')}
                  >
                    <button
                      type="button"
                      className={`nav-link nav-dropdown-trigger ${active ? 'active' : ''}`}
                      onClick={() => setOpenDropdown(isOpen ? '' : item.id)}
                      aria-expanded={isOpen}
                      aria-haspopup="menu"
                    >
                      <span>{item.label}</span>
                      <ChevronDown size={14} />
                    </button>
                    {isOpen && (
                      <div className="nav-dropdown-menu" role="menu">
                        {item.children.map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            role="menuitem"
                            className="nav-dropdown-item"
                            onClick={() => setOpenDropdown('')}
                          >
                            <span>{sub.label}</span>
                            {sub.badge && (
                              <span
                                className="nav-dropdown-badge"
                                style={{
                                  background: sub.badge === 'PRO' ? '#fef3c7' : sub.badge === 'FREE' ? '#ecfdf5' : '#eff6ff',
                                  color: sub.badge === 'PRO' ? '#b45309' : sub.badge === 'FREE' ? '#047857' : '#1d4ed8',
                                }}
                              >
                                {sub.badge}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.id || item.href}
                  href={item.href}
                  className={`nav-link ${active ? 'active' : ''}`}
                  onClick={() => {
                    if (item.id === 'practice') {
                      window.dispatchEvent(new CustomEvent(ADMIN_TAB_EVENT, { detail: { forcePractice: true } }));
                    }
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="nav-hud">
            {adminHeaderButtons.map((adm) => (
              <Link
                key={adm.id}
                href={adm.href}
                className="admin-dashboard-nav-btn"
                aria-label={adm.label}
                title={adm.label}
              >
                <ShieldCheck size={14} color="#fbbf24" />
                <span>{adm.label}</span>
              </Link>
            ))}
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
            {utilityButtons.map((btn) => {
              if (btn.action === 'search') {
                return (
                  <button
                    key={btn.id}
                    type="button"
                    className="theme-toggle-btn search-nav-btn"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Search Subjects, Topics & MCQs"
                    title="Search Subjects, Topics & MCQs"
                  >
                    <Search size={14} />
                    <span>{btn.label}</span>
                  </button>
                );
              }
              if (btn.action === 'theme') {
                return (
                  <button
                    key={btn.id}
                    type="button"
                    className="theme-toggle-btn"
                    onClick={toggleTheme}
                    aria-label={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
                    title={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
                  >
                    {theme === 'dark' ? <Sun size={14} color="#fbbf24" /> : <Moon size={14} />}
                    <span>{theme === 'dark' ? 'Day' : 'Night'}</span>
                  </button>
                );
              }
              if (btn.action === 'subscribe') {
                return (
                  <button
                    key={btn.id}
                    type="button"
                    className="subscribe-nav-btn"
                    onClick={() => {
                      setSubMsg(null);
                      setSubOpen(true);
                    }}
                    aria-label="Subscribe to GK Alerts"
                  >
                    <Bell size={14} />
                    <span>{btn.label}</span>
                  </button>
                );
              }
              return null;
            })}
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
          <div className="mobile-drawer">
            {/* Compact Mobile HUD + Subscribe strip (keeps top header clean on small phones) */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <Link href="/levels/" className="hud-pill level" onClick={() => setMenuOpen(false)}>
                  <Trophy size={13} color="#fbbf24" />
                  <span>Lv.{levelInfo.current.level}</span>
                </Link>
                <span className="hud-pill points">
                  <Zap size={13} />
                  <span>{points} pts</span>
                </span>
                <span className="hud-pill streak">
                  <Flame size={13} />
                  <span>{streak}</span>
                </span>
              </div>
              <button
                type="button"
                className="subscribe-nav-btn"
                onClick={() => {
                  setMenuOpen(false);
                  setSubMsg(null);
                  setSubOpen(true);
                }}
              >
                <Bell size={13} />
                <span>Subscribe</span>
              </button>
            </div>
            {navItems.map((item) => {
              if (Array.isArray(item.children) && item.children.length > 0) {
                return (
                  <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="nav-link" style={{ fontWeight: 800, padding: '6px 0 2px' }}>{item.label}</div>
                    <div style={{ paddingLeft: 14, display: 'flex', flexDirection: 'column', gap: 6, borderLeft: '2px solid #cbd5e1' }}>
                      {item.children.map((sub) => (
                        <Link
                          key={sub.id}
                          href={sub.href}
                          className="nav-link"
                          onClick={() => setMenuOpen(false)}
                          style={{ padding: '4px 0', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                        >
                          <span>{sub.label}</span>
                          {sub.badge && (
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '1px 6px', borderRadius: 999, background: sub.badge === 'PRO' ? '#fef3c7' : '#ecfdf5', color: sub.badge === 'PRO' ? '#b45309' : '#047857' }}>
                              {sub.badge}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={item.id || item.href}
                  href={item.href}
                  className="nav-link"
                  onClick={() => {
                    setMenuOpen(false);
                    if (item.id === 'practice') {
                      window.dispatchEvent(new CustomEvent(ADMIN_TAB_EVENT, { detail: { forcePractice: true } }));
                    }
                  }}
                  style={{ padding: '6px 0' }}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {searchOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Search Subjects, Topics and MCQs">
          <div className="modal-card" style={{ textAlign: 'left', maxWidth: 620, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.25rem', color: 'var(--text-strong)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Search size={20} color="#2563eb" /> Search Subjects, Topics &amp; MCQs
              </h2>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
                aria-label="Close Search"
              >
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (globalQuery.trim()) {
                  handleSearchNavigate(`/practice/?search=${encodeURIComponent(globalQuery.trim())}#quiz-arena`);
                }
              }}
              style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}
            >
              <input
                type="text"
                className="filter-input"
                style={{ flex: '1 1 200px' }}
                placeholder="Search Current Affairs, Literature, Odia, Physics, MCQs..."
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
                <Search size={15} /> Search
              </button>
            </form>

            {searchResults.subjects.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Subjects
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {searchResults.subjects.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="cat-chip"
                      onClick={() => handleSearchNavigate(`/practice/?category=${encodeURIComponent(cat)}#quiz-arena`)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.topics.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                  Topics &amp; Subcategories
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {searchResults.topics.map((t) => (
                    <button
                      key={`${t.cat}-${t.sub}`}
                      type="button"
                      className="q-pill subj"
                      style={{ border: '1px solid var(--border)', cursor: 'pointer' }}
                      onClick={() =>
                        handleSearchNavigate(`/practice/?category=${encodeURIComponent(t.cat)}&topic=${encodeURIComponent(t.sub)}#quiz-arena`)
                      }
                    >
                      {t.cat} › {t.sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Matching MCQs ({searchResults.mcqs.length})
              </div>
              {searchResults.mcqs.length === 0 ? (
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)', padding: '10px 0' }}>
                  No matching MCQs found for &quot;{globalQuery}&quot;.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {searchResults.mcqs.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        handleSearchNavigate(
                          `/practice/?category=${encodeURIComponent(m.mainCategory)}&topic=${encodeURIComponent(m.subCategory)}&search=${encodeURIComponent(m.question.slice(0, 32))}#quiz-arena`
                        )
                      }
                      style={{
                        textAlign: 'left',
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--input-bg)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--blue-accent)', marginBottom: 2 }}>
                        <BookOpen size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {m.mainCategory} › {m.subCategory}
                      </div>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-strong)' }}>
                        {m.question}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Subscribe to GK India Academy">
          <div className="modal-card" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.3rem', color: 'var(--text-strong)', display: 'flex', alignItems: 'center', gap: 8 }}>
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
                <CheckCircle2 size={16} /> {subLoading ? 'Saving...' : 'Subscribe'}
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
            <h2 style={{ fontSize: '1.6rem', color: 'var(--text-strong)', marginBottom: 8 }}>
              Level {levelUpModal.level}: {levelUpModal.title}
            </h2>
            <p style={{ color: '#475569', fontSize: '0.95rem', marginBottom: 22 }}>
              Awesome progress! Keep solving MCQs and maintain your streak to reach the top rank.
            </p>
            <button type="button" className="btn btn-gold" onClick={dismissLevelUp} style={{ width: '100%' }}>
              Keep Practising
            </button>
          </div>
        </div>
      )}
    </>
  );
}
