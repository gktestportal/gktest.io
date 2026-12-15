'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Crown, Plus, RefreshCw, ShieldCheck, Settings, Trash2, Users, XCircle } from 'lucide-react';
import { PREMIUM_SUBJECT_CATEGORIES } from '@/data/premiumResources';
import { MAIN_CATEGORIES } from '@/data/questions';
import { DEFAULT_CLIENT_PLANS, fetchPortalSettings, fetchSubscriptionPlans } from '@/lib/portalStore';

const ADMIN_AUTH_HEADER = 'gktest-admin-urmilasamal100@gmail.com';

export default function AdminPortalsManager({
  pendingReviewQuestions = [],
  onApproveDraft,
  onRejectDraft,
}) {
  const [settings, setSettings] = useState({
    freeDailyLimit: 15,
    freeMockTestsEnabled: true,
    premiumFeaturesEnabled: true,
    aiGenerationEnabled: true,
  });
  const [plans, setPlans] = useState(DEFAULT_CLIENT_PLANS);
  const [adminData, setAdminData] = useState({ d1Connected: false, subscriptions: [], transactions: [], students: [] });
  const [statusMsg, setStatusMsg] = useState('');

  // Grant/manage subscription form
  const [grantEmail, setGrantEmail] = useState('');
  const [grantTier, setGrantTier] = useState('premium');
  const [grantDays, setGrantDays] = useState(30);

  // Study material publish form
  const [matTitle, setMatTitle] = useState('');
  const [matSubject, setMatSubject] = useState(PREMIUM_SUBJECT_CATEGORIES[3].name);
  const [matTier, setMatTier] = useState('premium');
  const [matContent, setMatContent] = useState('');

  async function loadAll() {
    const [cfg, pl] = await Promise.all([fetchPortalSettings(), fetchSubscriptionPlans()]);
    setSettings(cfg);
    setPlans(pl);
    try {
      const res = await fetch('/api/admin/subscriptions', {
        headers: { 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setAdminData(data);
      }
    } catch (_) {}
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSettings(e) {
    e.preventDefault();
    try {
      const res = await fetch('/api/portal/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setStatusMsg('Portal settings & free daily limit saved!');
        setTimeout(() => setStatusMsg(''), 3500);
      }
    } catch (_) {}
  }

  async function handlePlanUpdate(plan, newPrice) {
    try {
      const res = await fetch('/api/subscriptions/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify({ ...plan, priceInr: Number(newPrice) }),
      });
      if (res.ok) {
        setStatusMsg(`Updated ${plan.name} price to ₹${newPrice}.`);
        loadAll();
      }
    } catch (_) {}
  }

  async function handleGrantSubscription(e) {
    e.preventDefault();
    if (!grantEmail.trim()) return;
    const expiresAt = grantTier === 'premium'
      ? new Date(Date.now() + Number(grantDays || 30) * 86400000).toISOString()
      : null;
    try {
      const res = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify({
          email: grantEmail.trim().toLowerCase(),
          tier: grantTier,
          status: grantTier === 'premium' ? 'active' : 'free',
          expiresAt,
        }),
      });
      if (res.ok) {
        setStatusMsg(`Updated ${grantEmail.trim()} to ${grantTier.toUpperCase()} access.`);
        setGrantEmail('');
        loadAll();
      }
    } catch (_) {}
  }

  async function handlePublishMaterial(e) {
    e.preventDefault();
    if (!matTitle.trim() || !matContent.trim()) return;
    try {
      const res = await fetch('/api/portal/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Auth': ADMIN_AUTH_HEADER },
        body: JSON.stringify({
          kind: 'material',
          title: matTitle.trim(),
          subject: matSubject,
          accessTier: matTier,
          content: matContent.trim(),
        }),
      });
      if (res.ok) {
        setStatusMsg(`Published study material to ${matTier.toUpperCase()} portal!`);
        setMatTitle('');
        setMatContent('');
      }
    } catch (_) {}
  }

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {statusMsg && (
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', padding: 12, borderRadius: 10, fontWeight: 700 }}>
          {statusMsg}
        </div>
      )}

      {/* 1. AI Question Review & Approval Queue */}
      <div className="quiz-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="#d97706" /> AI Draft Review Queue ({pendingReviewQuestions.length})
          </h2>
          <button type="button" className="btn btn-secondary" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        {pendingReviewQuestions.length === 0 ? (
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
            No pending AI-generated drafts waiting for approval right now.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {pendingReviewQuestions.map((q) => (
              <div key={q.id} style={{ border: '1px solid #fde68a', background: '#fffbeb', borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 700, color: '#0f2744', marginBottom: 4 }}>{q.question}</div>
                <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: 10 }}>
                  {q.mainCategory} › {q.subCategory} • Answer: {q.options?.[q.correctIndex]}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#d97706' }}
                    onClick={() => onApproveDraft(q.id, 'premium')}
                  >
                    <Crown size={13} /> Approve to Premium Bank
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => onApproveDraft(q.id, 'free')}
                  >
                    <CheckCircle2 size={13} /> Approve as Free
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#dc2626' }}
                    onClick={() => onRejectDraft(q.id)}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Free Practice Limits & Feature Access Controls */}
      <div className="quiz-card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Settings size={18} color="#2563eb" /> Portal Limits &amp; Feature Controls
        </h2>
        <form onSubmit={saveSettings} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, alignItems: 'end' }}>
          <label className="admin-field">
            <span>Free Daily Practice Limit (MCQs/day)</span>
            <input
              type="number"
              min={1}
              max={500}
              className="filter-input"
              value={settings.freeDailyLimit}
              onChange={(e) => setSettings((s) => ({ ...s, freeDailyLimit: Number(e.target.value || 15) }))}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={settings.freeMockTestsEnabled !== false}
              onChange={(e) => setSettings((s) => ({ ...s, freeMockTestsEnabled: e.target.checked }))}
            />
            Free Basic Mock Tests Enabled
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={settings.aiGenerationEnabled !== false}
              onChange={(e) => setSettings((s) => ({ ...s, aiGenerationEnabled: e.target.checked }))}
            />
            Premium AI Studio Enabled
          </label>
          <button type="submit" className="btn btn-primary">Save Portal Controls</button>
        </form>
      </div>

      {/* 3. Subscription Plans & Student Subscriptions */}
      <div className="quiz-card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Crown size={18} color="#d97706" /> Subscription Plans &amp; Student Access Management
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 18 }}>
          {plans.map((p) => (
            <div key={p.id} className="card" style={{ padding: 14 }}>
              <div style={{ fontWeight: 800 }}>{p.name}</div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 8 }}>
                {p.billingCycle} • {p.durationDays} days
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span>₹</span>
                <input
                  type="number"
                  className="filter-input"
                  defaultValue={p.priceInr}
                  onBlur={(e) => {
                    if (Number(e.target.value) !== p.priceInr) handlePlanUpdate(p, e.target.value);
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleGrantSubscription} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 18 }}>
          <input
            type="email"
            className="filter-input"
            placeholder="Student Email *"
            value={grantEmail}
            onChange={(e) => setGrantEmail(e.target.value)}
            required
          />
          <select className="filter-select" value={grantTier} onChange={(e) => setGrantTier(e.target.value)}>
            <option value="premium">Set Premium Active</option>
            <option value="free">Downgrade to Free</option>
          </select>
          <input
            type="number"
            min={1}
            className="filter-input"
            placeholder="Duration Days (e.g. 30)"
            value={grantDays}
            onChange={(e) => setGrantDays(Number(e.target.value || 30))}
          />
          <button type="submit" className="btn btn-primary">Update Student Access</button>
        </form>

        <div style={{ fontSize: '0.85rem', color: '#475569' }}>
          <strong>Active D1 Records:</strong> Students ({adminData.students?.length || 0}) • Subscriptions ({adminData.subscriptions?.length || 0}) • Payment Transactions ({adminData.transactions?.length || 0})
        </div>
        {(adminData.subscriptions || []).length > 0 && (
          <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
            {adminData.subscriptions.slice(0, 10).map((s) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: '0.84rem' }}>
                <span><strong>{s.student_email}</strong> • {s.tier?.toUpperCase()} ({s.status})</span>
                <span>{s.expires_at ? `Expires: ${new Date(s.expires_at).toLocaleDateString()}` : 'No expiry'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Upload Study Materials (Free / Premium) */}
      <div className="quiz-card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={18} color="#059669" /> Publish Study Material / Interview Notes
        </h2>
        <form onSubmit={handlePublishMaterial} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
            <input className="filter-input" placeholder="Material Title *" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} required />
            <select className="filter-select" value={matSubject} onChange={(e) => setMatSubject(e.target.value)}>
              {PREMIUM_SUBJECT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
              {MAIN_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select className="filter-select" value={matTier} onChange={(e) => setMatTier(e.target.value)}>
              <option value="premium">Premium Exclusive</option>
              <option value="free">Free Aspirant Material</option>
            </select>
          </div>
          <textarea
            className="filter-input"
            rows={3}
            placeholder="Study notes summary / case study / downloadable guidance..."
            value={matContent}
            onChange={(e) => setMatContent(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
            <Plus size={15} /> Publish Study Material
          </button>
        </form>
      </div>
    </div>
  );
}
