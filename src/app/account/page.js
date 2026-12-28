'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { KeyRound, LogIn, LogOut, Trophy, UserCheck } from 'lucide-react';
import { sendResendEmail } from '@/lib/resendEmail';
import { trackStudentRegistration } from '@/lib/analyticsStore';
import {
  passwordResetTemplate,
  signupWelcomeTemplate,
  winCelebrationTemplate,
} from '@/lib/emailTemplates';
import { useQuiz } from '@/context/QuizContext';
import {
  clearStudentSession,
  loginStudentAccount,
  registerStudentAccount,
} from '@/lib/portalStore';

const STUDENT_KEY = 'gk_india_academy_student_v1';

export default function AccountPage() {
  const { points, levelInfo, accessContext, refreshAccessContext } = useQuiz();
  const [tab, setTab] = useState('signup'); // 'signin' | 'signup' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [targetExam, setTargetExam] = useState('UPSC / State PSC');
  const [savedProfile, setSavedProfile] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STUDENT_KEY);
      if (raw) {
        setSavedProfile(JSON.parse(raw));
      }
    } catch (_) {}
  }, []);

  async function handleSignup(e) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const profile = { name: name.trim(), email: email.trim().toLowerCase(), targetExam };
    try {
      const res = await registerStudentAccount({
        fullName: profile.name,
        email: profile.email,
        password,
        targetExam: profile.targetExam,
      });
      setSavedProfile({ ...profile, subscription: res.subscription });
      await refreshAccessContext();
      trackStudentRegistration(profile);
      try {
        const tpl = signupWelcomeTemplate(profile);
        await sendResendEmail({ to: profile.email, subject: tpl.subject, html: tpl.html });
      } catch (_) {}
      setStatus({ ok: true, msg: `Account created for ${profile.email}! All subjects & mock tests are unlocked.` });
      setPassword('');
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleSignin(e) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await loginStudentAccount({ email: loginEmail.trim().toLowerCase(), password: loginPassword });
      setSavedProfile({ ...res.student, subscription: res.subscription });
      await refreshAccessContext();
      setLoginPassword('');
      setStatus({
        ok: true,
        msg: `Signed in as ${res.student.name}.`,
      });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    clearStudentSession();
    setSavedProfile(null);
    refreshAccessContext();
    setStatus({ ok: true, msg: 'Signed out.' });
  }

  async function handlePasswordReset(e) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    try {
      const tpl = passwordResetTemplate({
        name: savedProfile?.name || 'Aspirant',
        otpCode,
        resetUrl: 'https://gktest.io/account/',
      });
      await sendResendEmail({
        to: resetEmail.trim(),
        subject: tpl.subject,
        html: tpl.html,
      });
      setStatus({ ok: true, msg: `Reset code sent to ${resetEmail.trim()}.` });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleSendWinEmail() {
    if (!savedProfile?.email) return;
    setLoading(true);
    setStatus(null);
    try {
      const tpl = winCelebrationTemplate({
        name: savedProfile.name,
        level: levelInfo.current.level,
        levelTitle: levelInfo.current.title,
        points,
        badge: levelInfo.current.badge,
      });
      await sendResendEmail({
        to: savedProfile.email,
        subject: tpl.subject,
        html: tpl.html,
      });
      setStatus({ ok: true, msg: `Achievement email sent to ${savedProfile.email}!` });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 820 }}>
        <div className="quiz-card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCheck size={24} color="#1d4ed8" />
              <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.8rem)', margin: 0 }}>
                Aspirant Account
              </h1>
            </div>
            <Link href="/portal/free/" className="btn btn-secondary" style={{ padding: '7px 14px', fontSize: '0.84rem' }}>
              Mock Tests
            </Link>
          </div>

          {accessContext.authenticated && (
            <div
              style={{
                background: 'var(--blue-soft)',
                border: '1.5px solid var(--border)',
                padding: 16,
                borderRadius: 12,
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
                    {accessContext.student?.name || savedProfile?.name} ({accessContext.student?.email})
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Target: {accessContext.student?.targetExam || 'Competitive Exams'} • Level {levelInfo.current.level} ({points} XP)
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
                  <LogOut size={14} /> Logout
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                  onClick={handleSendWinEmail}
                  disabled={loading}
                >
                  <Trophy size={15} /> Send Badge
                </button>
              </div>
            </div>
          )}

          <div className="mode-tabs" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
            <button type="button" className={`mode-btn ${tab === 'signin' ? 'active' : ''}`} onClick={() => setTab('signin')}>
              <LogIn size={15} /> Sign In
            </button>
            <button type="button" className={`mode-btn ${tab === 'signup' ? 'active' : ''}`} onClick={() => setTab('signup')}>
              <UserCheck size={15} /> Sign Up
            </button>
            <button type="button" className={`mode-btn ${tab === 'reset' ? 'active' : ''}`} onClick={() => setTab('reset')}>
              <KeyRound size={15} /> Reset
            </button>
          </div>

          {status && (
            <div
              style={{
                background: status.ok ? '#ecfdf5' : '#fef2f2',
                color: status.ok ? '#065f46' : '#991b1b',
                padding: 12,
                borderRadius: 10,
                marginBottom: 16,
                fontWeight: 600,
              }}
            >
              {status.msg}
            </div>
          )}

          {tab === 'signin' && (
            <form onSubmit={handleSignin} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
              <input
                type="email"
                className="filter-input"
                placeholder="Email *"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
              <input
                type="password"
                className="filter-input"
                placeholder="Password *"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {tab === 'signup' && (
            <form onSubmit={handleSignup} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
              <input
                type="text"
                className="filter-input"
                placeholder="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                type="email"
                className="filter-input"
                placeholder="Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                type="password"
                className="filter-input"
                placeholder="Create Password (min 6 chars) *"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <select className="filter-select" value={targetExam} onChange={(e) => setTargetExam(e.target.value)}>
                <option value="UPSC / State PSC">UPSC / State PSC</option>
                <option value="SSC CGL / CHSL">SSC CGL / CHSL</option>
                <option value="IBPS / SBI / Banking">IBPS / SBI / Banking</option>
                <option value="Teaching / CTET / OTET">Teaching / CTET / OTET</option>
                <option value="RRB NTPC / Railway">RRB NTPC / Railway</option>
                <option value="Odisha State Exams">Odisha SSC / OSSSC</option>
              </select>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Account'}
              </button>
            </form>
          )}

          {tab === 'reset' && (
            <form onSubmit={handlePasswordReset} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
              <input
                type="email"
                className="filter-input"
                placeholder="Enter registered email *"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Sending...' : 'Send Code'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
