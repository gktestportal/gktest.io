'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Crown, KeyRound, LogIn, LogOut, ShieldCheck, Trophy, UserCheck } from 'lucide-react';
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
  createSubscriptionOrder,
  DEFAULT_CLIENT_PLANS,
  fetchSubscriptionPlans,
  loginStudentAccount,
  registerStudentAccount,
  verifySubscriptionOrder,
} from '@/lib/portalStore';

const STUDENT_KEY = 'gk_india_academy_student_v1';

export default function AccountPage() {
  const { points, levelInfo, accessContext, refreshAccessContext } = useQuiz();
  const [tab, setTab] = useState('signup'); // 'signin' | 'signup' | 'upgrade' | 'reset'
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

  // Subscription Upgrade state
  const [plans, setPlans] = useState(DEFAULT_CLIENT_PLANS);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('razorpay_upi');
  const [paymentRef, setPaymentRef] = useState('');

  useEffect(() => {
    fetchSubscriptionPlans().then(setPlans).catch(() => {});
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
      setStatus({ ok: true, msg: `Free Aspirant Account registered for ${profile.email}! You can now practice in Free Portal or upgrade anytime.` });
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
        msg: `Signed in as ${res.student.name} (${res.subscription?.tier === 'premium' ? 'Premium Pro Active' : 'Free Aspirant'}).`,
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
    setActiveOrder(null);
    refreshAccessContext();
    setStatus({ ok: true, msg: 'Signed out of student account.' });
  }

  async function handleStartUpgrade(plan) {
    setLoading(true);
    setStatus(null);
    try {
      const order = await createSubscriptionOrder(plan.id, paymentMethod);
      setSelectedPlan(plan);
      setActiveOrder(order);
      setPaymentRef(`PAY-${order.orderId.slice(-6).toUpperCase()}`);
      setStatus({
        ok: true,
        msg: `Server Order ${order.orderId} created for ${plan.name} (₹${plan.priceInr}). Complete gateway payment reference verification below to activate.`,
      });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
      if (err.message.toLowerCase().includes('sign in')) setTab('signin');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyPayment(e) {
    e.preventDefault();
    if (!activeOrder) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await verifySubscriptionOrder({
        orderId: activeOrder.orderId,
        orderSignature: activeOrder.orderSignature,
        paymentReference: paymentRef,
      });
      await refreshAccessContext();
      setActiveOrder(null);
      setSelectedPlan(null);
      setStatus({
        ok: true,
        msg: `Payment verified on server! Premium Aspirant access activated until ${new Date(res.subscription.expiresAt).toLocaleDateString()}.`,
      });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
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

  const isPremium = Boolean(accessContext.isPremium || accessContext.isAdmin);
  const sub = accessContext.subscription || {};

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 920 }}>
        <div className="quiz-card" style={{ padding: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCheck size={24} color="#1d4ed8" />
              <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.8rem)', margin: 0 }}>
                Aspirant Account, Subscription &amp; Access
              </h1>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link href="/portal/free/" className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: '0.84rem' }}>
                Free Portal
              </Link>
              <Link href="/portal/premium/" className="btn btn-primary" style={{ padding: '7px 12px', fontSize: '0.84rem', background: '#d97706' }}>
                <Crown size={14} /> Premium Portal
              </Link>
            </div>
          </div>

          {accessContext.authenticated && (
            <div
              style={{
                background: isPremium ? 'rgba(245, 158, 11, 0.12)' : '#eff6ff',
                border: `1.5px solid ${isPremium ? '#f59e0b' : '#bfdbfe'}`,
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
                    Target: {accessContext.student?.targetExam || 'Competitive Exams'} • Rank: Level {levelInfo.current.level} ({points} XP)
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span
                    className="pill"
                    style={{
                      background: isPremium ? '#fef3c7' : '#e0f2fe',
                      color: isPremium ? '#b45309' : '#0369a1',
                      fontWeight: 800,
                    }}
                  >
                    {isPremium ? '👑 PREMIUM ACTIVE' : sub.status === 'expired' ? 'SUBSCRIPTION EXPIRED' : 'FREE ASPIRANT'}
                  </span>
                  <button type="button" onClick={handleLogout} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.8rem' }}>
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              </div>
              {sub.expiresAt && (
                <div style={{ fontSize: '0.82rem', marginTop: 8, fontWeight: 600 }}>
                  Subscription Start: {sub.startsAt ? new Date(sub.startsAt).toLocaleDateString() : '—'} • Expiry Date:{' '}
                  {new Date(sub.expiresAt).toLocaleDateString()}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                  onClick={handleSendWinEmail}
                  disabled={loading}
                >
                  <Trophy size={15} /> Send Level Achievement Email
                </button>
                {!isPremium && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '8px 14px', fontSize: '0.85rem', background: '#d97706' }}
                    onClick={() => setTab('upgrade')}
                  >
                    <Crown size={15} /> Upgrade to Premium
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mode-tabs" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
            <button type="button" className={`mode-btn ${tab === 'signin' ? 'active' : ''}`} onClick={() => setTab('signin')}>
              <LogIn size={15} /> Sign In
            </button>
            <button type="button" className={`mode-btn ${tab === 'signup' ? 'active' : ''}`} onClick={() => setTab('signup')}>
              <UserCheck size={15} /> Register Free
            </button>
            <button type="button" className={`mode-btn ${tab === 'upgrade' ? 'active' : ''}`} onClick={() => setTab('upgrade')}>
              <Crown size={15} /> Premium Plans &amp; Renewal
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
                placeholder="Registered Email *"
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
                {loading ? 'Signing in...' : 'Sign In to Student Portal'}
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
                <option value="UPSC / State PSC">UPSC / State PSC (IAS / OPSC OAS)</option>
                <option value="SSC CGL / CHSL">SSC CGL / CHSL / CPO</option>
                <option value="IBPS / SBI / Banking">IBPS / SBI / RBI Banking</option>
                <option value="Teaching / CTET / OTET">Teaching / CTET / OTET</option>
                <option value="RRB NTPC / Railway">RRB NTPC / Railway</option>
                <option value="Odisha State Exams">Odisha SSC / OSSSC</option>
              </select>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Free Aspirant Account'}
              </button>
            </form>
          )}

          {tab === 'upgrade' && (
            <div>
              <h2 style={{ margin: '0 0 8px' }}>Premium Subscription Plans</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
                Every upgrade generates a signed server order verified by GKTest Academy backend before activating Premium access.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 22 }}>
                {plans.map((p) => (
                  <div key={p.id} className="card" style={{ padding: 18, border: p.billingCycle === 'annual' ? '2px solid #f59e0b' : '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#d97706', textTransform: 'uppercase' }}>
                      {p.billingCycle}
                    </div>
                    <h3 style={{ margin: '4px 0 8px', fontSize: '1.05rem' }}>{p.name}</h3>
                    <div style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: 8 }}>
                      ₹{p.priceInr}{' '}
                      <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-secondary)' }}>/ {p.durationDays}d</span>
                    </div>
                    <ul style={{ margin: '0 0 14px', paddingLeft: 16, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {(p.features || []).map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center', fontSize: '0.84rem' }}
                      disabled={loading}
                      onClick={() => handleStartUpgrade(p)}
                    >
                      {isPremium ? 'Renew / Extend' : 'Select Plan'}
                    </button>
                  </div>
                ))}
              </div>

              {activeOrder && (
                <form
                  onSubmit={handleVerifyPayment}
                  className="card"
                  style={{ padding: 20, border: '2px solid #10b981', background: 'rgba(16, 185, 129, 0.05)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <ShieldCheck size={18} color="#059669" />
                    <strong>Server Payment Verification — Order {activeOrder.orderId}</strong>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0 0 12px' }}>
                    Plan: <strong>{selectedPlan?.name}</strong> (₹{selectedPlan?.priceInr}). Enter gateway payment reference / UTR to verify with the server.
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 12 }}>
                    <select className="filter-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      <option value="razorpay_upi">UPI / Razorpay Gateway</option>
                      <option value="card">Debit / Credit Card</option>
                      <option value="netbanking">NetBanking</option>
                    </select>
                    <input
                      className="filter-input"
                      placeholder="Gateway Payment Reference / UTR *"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={loading} style={{ background: '#059669' }}>
                    <CheckCircle2 size={16} /> Verify Payment &amp; Activate Premium
                  </button>
                </form>
              )}
            </div>
          )}

          {tab === 'reset' && (
            <form onSubmit={handlePasswordReset} style={{ display: 'grid', gap: 12, maxWidth: 480 }}>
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
