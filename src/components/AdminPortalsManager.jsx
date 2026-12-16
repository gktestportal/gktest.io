'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Crown, Layers, Pencil, Plus, RefreshCw, ShieldCheck, Settings, Trash2, XCircle } from 'lucide-react';
import { DEFAULT_UNIFIED_SUBJECTS } from '@/data/premiumResources';
import { DEFAULT_CLIENT_PLANS, fetchPortalSettings, fetchSubscriptionPlans } from '@/lib/portalStore';

const ADMIN_AUTH_HEADER = 'gktest-admin-urmilasamal100@gmail.com';

const CATEGORY_GROUPS = [
  'Core GK & Academic',
  'State & Regional GK',
  'Specialised & Aptitude',
  'UPSC & Civil Services',
  'Exams & Practice Series',
  'Personality & Interview',
];

export default function AdminPortalsManager({
  portalSubjects = DEFAULT_UNIFIED_SUBJECTS,
  onSaveSubjectConfig,
  onDeleteSubjectConfig,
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

  // Subject Management state
  const [subjectFilter, setSubjectFilter] = useState('all'); // 'all' | 'free' | 'premium'
  const [editingSubjectId, setEditingSubjectId] = useState('');
  const [previousName, setPreviousName] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjGroup, setSubjGroup] = useState(CATEGORY_GROUPS[0]);
  const [subjIcon, setSubjIcon] = useState('📚');
  const [subjAccess, setSubjAccess] = useState('free');
  const [subjStatus, setSubjStatus] = useState('published');
  const [syncItemsTier, setSyncItemsTier] = useState(true);
  const [subjTopics, setSubjTopics] = useState([]);
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicAccess, setNewTopicAccess] = useState('free');

  // Grant/manage subscription form
  const [grantEmail, setGrantEmail] = useState('');
  const [grantTier, setGrantTier] = useState('premium');
  const [grantDays, setGrantDays] = useState(30);

  // Study material publish form
  const [matTitle, setMatTitle] = useState('');
  const [matSubject, setMatSubject] = useState('State Special GK');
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

  const filteredSubjects = useMemo(() => {
    return portalSubjects.filter((s) => {
      if (subjectFilter === 'free') return s.accessLevel !== 'premium';
      if (subjectFilter === 'premium') return s.accessLevel === 'premium';
      return true;
    });
  }, [portalSubjects, subjectFilter]);

  function startEditSubject(s) {
    setEditingSubjectId(s.id);
    setPreviousName(s.name);
    setSubjName(s.name);
    setSubjDesc(s.description || '');
    setSubjGroup(s.categoryGroup || CATEGORY_GROUPS[0]);
    setSubjIcon(s.icon || '📚');
    setSubjAccess(s.accessLevel === 'premium' ? 'premium' : 'free');
    setSubjStatus(s.status === 'draft' ? 'draft' : 'published');
    setSubjTopics(
      (s.topics || []).map((t) =>
        typeof t === 'string' ? { name: t, accessLevel: s.accessLevel === 'premium' ? 'premium' : 'free' } : { ...t }
      )
    );
    setNewTopicAccess(s.accessLevel === 'premium' ? 'premium' : 'free');
  }

  function resetSubjectForm() {
    setEditingSubjectId('');
    setPreviousName('');
    setSubjName('');
    setSubjDesc('');
    setSubjGroup(CATEGORY_GROUPS[0]);
    setSubjIcon('📚');
    setSubjAccess('free');
    setSubjStatus('published');
    setSubjTopics([]);
    setNewTopicName('');
    setNewTopicAccess('free');
  }

  function handleAddTopicToForm() {
    if (!newTopicName.trim()) return;
    setSubjTopics((prev) => [...prev, { name: newTopicName.trim(), accessLevel: newTopicAccess }]);
    setNewTopicName('');
  }

  async function handleSaveSubject(e) {
    e.preventDefault();
    if (!subjName.trim() || !onSaveSubjectConfig) return;
    await onSaveSubjectConfig(
      {
        id: editingSubjectId || `subj_${subjName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: subjName.trim(),
        description: subjDesc.trim(),
        categoryGroup: subjGroup,
        icon: subjIcon || '📚',
        accessLevel: subjAccess,
        status: subjStatus,
        topics: subjTopics,
      },
      { previousName, syncItemsTier }
    );
    setStatusMsg(`Saved subject "${subjName.trim()}" (${subjAccess.toUpperCase()} • ${subjStatus.toUpperCase()})! Both portals updated.`);
    resetSubjectForm();
    setTimeout(() => setStatusMsg(''), 4000);
  }

  async function quickToggleSubjectAccess(s) {
    if (!onSaveSubjectConfig) return;
    const nextAccess = s.accessLevel === 'premium' ? 'free' : 'premium';
    const nextTopics = (s.topics || []).map((t) =>
      typeof t === 'string' ? { name: t, accessLevel: nextAccess } : { ...t, accessLevel: nextAccess }
    );
    await onSaveSubjectConfig(
      { ...s, accessLevel: nextAccess, topics: nextTopics },
      { previousName: s.name, syncItemsTier: true }
    );
    setStatusMsg(`Updated "${s.name}" access level to ${nextAccess.toUpperCase()} across Free & Premium portals!`);
    setTimeout(() => setStatusMsg(''), 3500);
  }

  async function quickToggleSubjectStatus(s) {
    if (!onSaveSubjectConfig) return;
    const nextStatus = s.status === 'draft' ? 'published' : 'draft';
    await onSaveSubjectConfig({ ...s, status: nextStatus }, { previousName: s.name });
    setStatusMsg(`Set "${s.name}" status to ${nextStatus.toUpperCase()}.`);
    setTimeout(() => setStatusMsg(''), 3000);
  }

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

      {/* 0. UNIFIED SUBJECT, TOPIC & ACCESS LEVEL MANAGEMENT */}
      <div className="quiz-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={20} color="#1d4ed8" /> Unified Subject, Topic &amp; Access Management ({portalSubjects.length})
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              Changes automatically update both Free &amp; Premium portals while preserving existing MCQs and progress.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['all', 'free', 'premium'].map((f) => (
              <button
                key={f}
                type="button"
                className={subjectFilter === f ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '6px 12px', fontSize: '0.8rem', textTransform: 'capitalize' }}
                onClick={() => setSubjectFilter(f)}
              >
                {f} ({f === 'all' ? portalSubjects.length : portalSubjects.filter((s) => s.accessLevel === f).length})
              </button>
            ))}
          </div>
        </div>

        {/* Add / Edit Subject Form */}
        <form onSubmit={handleSaveSubject} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 18, background: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>{editingSubjectId ? `Editing Subject: ${subjName}` : 'Add New Subject or Click Edit Below'}</strong>
            {editingSubjectId && (
              <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={resetSubjectForm}>
                Cancel Edit
              </button>
            )}
          </div>
          <div className="admin-form-grid" style={{ marginBottom: 10 }}>
            <input className="filter-input" placeholder="Subject Name *" value={subjName} onChange={(e) => setSubjName(e.target.value)} required />
            <select className="filter-select" value={subjGroup} onChange={(e) => setSubjGroup(e.target.value)}>
              {CATEGORY_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <input className="filter-input" placeholder="Icon (e.g. 🗺️)" value={subjIcon} onChange={(e) => setSubjIcon(e.target.value)} />
            <select className="filter-select" value={subjAccess} onChange={(e) => setSubjAccess(e.target.value)}>
              <option value="free">Access Level: Free</option>
              <option value="premium">Access Level: Premium</option>
            </select>
            <select className="filter-select" value={subjStatus} onChange={(e) => setSubjStatus(e.target.value)}>
              <option value="published">Status: Published</option>
              <option value="draft">Status: Draft (Hidden)</option>
            </select>
          </div>
          <textarea
            className="filter-input"
            rows={2}
            placeholder="Subject Description *"
            value={subjDesc}
            onChange={(e) => setSubjDesc(e.target.value)}
            required
            style={{ marginBottom: 10 }}
          />

          {/* Topic Management inside Subject */}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginBottom: 10 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Topics ({subjTopics.length}) — assign Free or Premium per topic:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <input
                className="filter-input"
                style={{ flex: '1 1 220px' }}
                placeholder="Add topic name (e.g. Karnataka Special GK)"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
              />
              <select className="filter-select" value={newTopicAccess} onChange={(e) => setNewTopicAccess(e.target.value)}>
                <option value="free">Topic: Free</option>
                <option value="premium">Topic: Premium</option>
              </select>
              <button type="button" className="btn btn-secondary" onClick={handleAddTopicToForm}>
                <Plus size={14} /> Add Topic
              </button>
            </div>
            {subjTopics.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {subjTopics.map((t, idx) => (
                  <span
                    key={`${t.name}-${idx}`}
                    className="pill"
                    style={{
                      background: t.accessLevel === 'premium' ? '#fef3c7' : '#ecfdf5',
                      color: t.accessLevel === 'premium' ? '#b45309' : '#047857',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span>{t.name}</span>
                    <button
                      type="button"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 800, color: 'inherit' }}
                      onClick={() =>
                        setSubjTopics((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, accessLevel: item.accessLevel === 'premium' ? 'free' : 'premium' } : item
                          )
                        )
                      }
                      title="Toggle topic Free/Premium"
                    >
                      [{t.accessLevel === 'premium' ? 'PREMIUM' : 'FREE'}]
                    </button>
                    <button
                      type="button"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#dc2626', fontWeight: 800 }}
                      onClick={() => setSubjTopics((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove topic"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', fontWeight: 600 }}>
              <input type="checkbox" checked={syncItemsTier} onChange={(e) => setSyncItemsTier(e.target.checked)} />
              Sync existing questions &amp; materials in this subject to selected Access Level
            </label>
            <button type="submit" className="btn btn-primary">
              <CheckCircle2 size={15} /> {editingSubjectId ? 'Update Subject' : 'Save New Subject'}
            </button>
          </div>
        </form>

        {/* Subjects List Table */}
        <div style={{ display: 'grid', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
          {filteredSubjects.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                padding: '10px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                background: s.status === 'draft' ? '#f8fafc' : '#ffffff',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>{s.icon}</span>
                  <strong style={{ color: '#0f2744' }}>{s.name}</strong>
                  <span
                    className="pill"
                    style={{
                      background: s.accessLevel === 'premium' ? '#fef3c7' : '#ecfdf5',
                      color: s.accessLevel === 'premium' ? '#b45309' : '#047857',
                      fontWeight: 800,
                      fontSize: '0.7rem',
                    }}
                  >
                    {s.accessLevel === 'premium' ? 'PREMIUM' : 'FREE'}
                  </span>
                  <span className="pill" style={{ fontSize: '0.7rem' }}>
                    {s.status === 'draft' ? 'DRAFT' : 'PUBLISHED'}
                  </span>
                  <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                    {(s.topics || []).length} topics • {s.categoryGroup}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>{s.description}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => quickToggleSubjectAccess(s)}>
                  Set {s.accessLevel === 'premium' ? 'Free' : 'Premium'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => quickToggleSubjectStatus(s)}>
                  {s.status === 'draft' ? 'Publish' : 'Set Draft'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ padding: '5px 8px' }} onClick={() => startEditSubject(s)} title="Edit Subject & Topics">
                  <Pencil size={14} color="#2563eb" />
                </button>
                {onDeleteSubjectConfig && !DEFAULT_UNIFIED_SUBJECTS.some((d) => d.id === s.id) && (
                  <button type="button" className="btn btn-secondary" style={{ padding: '5px 8px' }} onClick={() => onDeleteSubjectConfig(s.id)} title="Delete Custom Subject">
                    <Trash2 size={14} color="#dc2626" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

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
                    style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#4338ca' }}
                    onClick={() => onApproveDraft(q.id, 'both')}
                  >
                    <CheckCircle2 size={13} /> Approve to Both Portals
                  </button>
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
              {portalSubjects.map((c) => (
                <option key={c.id} value={c.name}>{c.name} ({c.accessLevel})</option>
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
