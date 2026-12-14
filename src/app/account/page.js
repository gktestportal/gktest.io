'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, Trophy, UserCheck } from 'lucide-react';
import { sendResendEmail } from '@/lib/resendEmail';
import { trackStudentRegistration } from '@/lib/analyticsStore';
import {
  passwordResetTemplate,
  signupWelcomeTemplate,
  winCelebrationTemplate,
} from '@/lib/emailTemplates';
import { useQuiz } from '@/context/QuizContext';

const STUDENT_KEY = 'gk_india_academy_student_v1';

export default function AccountPage() {
  const { points, levelInfo } = useQuiz();
  const [tab, setTab] = useState('signup'); // 'signup' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [targetExam, setTargetExam] = useState('UPSC / State PSC');
  const [savedProfile, setSavedProfile] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STUDENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSavedProfile(parsed);
      }
    } catch (_) {}
  }, []);

  async function handleSignup(e) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const profile = { name: name.trim(), email: email.trim(), targetExam };
    try {
      localStorage.setItem(STUDENT_KEY, JSON.stringify(profile));
      setSavedProfile(profile);
      trackStudentRegistration(profile);
      const tpl = signupWelcomeTemplate(profile);
      await sendResendEmail({
        to: profile.email,
        subject: tpl.subject,
        html: tpl.html,
      });
      setStatus({ ok: true, msg: `Account saved and welcome email sent to ${profile.email} via Resend!` });
    } catch (err) {
      setStatus({ ok: true, msg: `Profile saved locally! (Email note: ${err.message})` });
    } finally {
      setLoading(false);
    }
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
      setStatus({ ok: true, msg: `Password reset email with verification code sent to ${resetEmail.trim()}!` });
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
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="quiz-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <UserCheck size={22} color="#1d4ed8" />
            <h1 style={{ fontSize: '1.7rem', color: '#0f2744' }}>Aspirant Account &amp; Email Alerts</h1>
          </div>

          {savedProfile && (
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: 14, borderRadius: 12, marginBottom: 18 }}>
              <div style={{ fontWeight: 700, color: '#0f2744' }}>
                Signed in as {savedProfile.name} ({savedProfile.email})
              </div>
              <div style={{ fontSize: '0.85rem', color: '#475569', marginTop: 4 }}>
                Target: {savedProfile.targetExam} • Current Rank: Level {levelInfo.current.level} ({points} XP)
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 10, padding: '8px 14px', fontSize: '0.85rem' }}
                onClick={handleSendWinEmail}
                disabled={loading}
              >
                <Trophy size={15} /> Send My Level Achievement Email
              </button>
            </div>
          )}

          <div className="mode-tabs" style={{ marginBottom: 16 }}>
            <button type="button" className={`mode-btn ${tab === 'signup' ? 'active' : ''}`} onClick={() => setTab('signup')}>
              <UserCheck size={15} /> Sign Up / Profile
            </button>
            <button type="button" className={`mode-btn ${tab === 'reset' ? 'active' : ''}`} onClick={() => setTab('reset')}>
              <KeyRound size={15} /> Password Reset
            </button>
          </div>

          {status && (
            <div
              style={{
                background: status.ok ? '#ecfdf5' : '#fef2f2',
                color: status.ok ? '#065f46' : '#991b1b',
                padding: 12,
                borderRadius: 10,
                marginBottom: 14,
                fontWeight: 600,
              }}
            >
              {status.msg}
            </div>
          )}

          {tab === 'signup' ? (
            <form onSubmit={handleSignup} style={{ display: 'grid', gap: 12 }}>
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
                placeholder="Email Address (for win & level-up emails) *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <select className="filter-select" value={targetExam} onChange={(e) => setTargetExam(e.target.value)}>
                <option value="UPSC / State PSC">UPSC / State PSC</option>
                <option value="SSC CGL / CHSL">SSC CGL / CHSL</option>
                <option value="Engineering / GATE">Engineering / GATE</option>
                <option value="Medical / NEET">Medical / NEET</option>
                <option value="School / Olympiad">School / Olympiad</option>
                <option value="AI & Computer Science">AI &amp; Computer Science</option>
              </select>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Free Aspirant Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordReset} style={{ display: 'grid', gap: 12 }}>
              <input
                type="email"
                className="filter-input"
                placeholder="Enter your registered email *"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Sending...' : 'Send Password Reset Code'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
