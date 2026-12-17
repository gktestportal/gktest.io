'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Layers, Pencil, Plus, RefreshCw, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { DEFAULT_UNIFIED_SUBJECTS } from '@/data/premiumResources';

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
  const [statusMsg, setStatusMsg] = useState('');

  // Subject Management state
  const [editingSubjectId, setEditingSubjectId] = useState('');
  const [previousName, setPreviousName] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjGroup, setSubjGroup] = useState(CATEGORY_GROUPS[0]);
  const [subjIcon, setSubjIcon] = useState('📚');
  const [subjStatus, setSubjStatus] = useState('published');
  const [subjTopics, setSubjTopics] = useState([]);
  const [newTopicName, setNewTopicName] = useState('');

  // Study material publish form
  const [matTitle, setMatTitle] = useState('');
  const [matSubject, setMatSubject] = useState('State Special GK');
  const [matContent, setMatContent] = useState('');

  function startEditSubject(s) {
    setEditingSubjectId(s.id);
    setPreviousName(s.name);
    setSubjName(s.name);
    setSubjDesc(s.description || '');
    setSubjGroup(s.categoryGroup || CATEGORY_GROUPS[0]);
    setSubjIcon(s.icon || '📚');
    setSubjStatus(s.status === 'draft' ? 'draft' : 'published');
    setSubjTopics(
      (s.topics || []).map((t) => (typeof t === 'string' ? { name: t, accessLevel: 'free' } : { ...t }))
    );
  }

  function resetSubjectForm() {
    setEditingSubjectId('');
    setPreviousName('');
    setSubjName('');
    setSubjDesc('');
    setSubjGroup(CATEGORY_GROUPS[0]);
    setSubjIcon('📚');
    setSubjStatus('published');
    setSubjTopics([]);
    setNewTopicName('');
  }

  function handleAddTopicToForm() {
    if (!newTopicName.trim()) return;
    setSubjTopics((prev) => [...prev, { name: newTopicName.trim(), accessLevel: 'free' }]);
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
        accessLevel: 'free',
        status: subjStatus,
        topics: subjTopics,
      },
      { previousName, syncItemsTier: false }
    );
    setStatusMsg(`Saved subject "${subjName.trim()}" (${subjStatus.toUpperCase()}).`);
    resetSubjectForm();
    setTimeout(() => setStatusMsg(''), 3500);
  }

  async function quickToggleSubjectStatus(s) {
    if (!onSaveSubjectConfig) return;
    const nextStatus = s.status === 'draft' ? 'published' : 'draft';
    await onSaveSubjectConfig({ ...s, status: nextStatus }, { previousName: s.name });
    setStatusMsg(`Set "${s.name}" to ${nextStatus.toUpperCase()}.`);
    setTimeout(() => setStatusMsg(''), 3000);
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
          accessTier: 'free',
          content: matContent.trim(),
        }),
      });
      if (res.ok) {
        setStatusMsg(`Published "${matTitle.trim()}" study note!`);
        setMatTitle('');
        setMatContent('');
        setTimeout(() => setStatusMsg(''), 3500);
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

      {/* 1. UNIFIED SUBJECT & TOPIC MANAGEMENT */}
      <div className="quiz-card">
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={20} color="#1d4ed8" /> Subjects &amp; Topics ({portalSubjects.length})
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
            All published subjects and topics are open to every learner across the site.
          </p>
        </div>

        <form onSubmit={handleSaveSubject} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 18, background: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>{editingSubjectId ? `Editing: ${subjName}` : 'Add or Edit Subject'}</strong>
            {editingSubjectId && (
              <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={resetSubjectForm}>
                Cancel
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
            <select className="filter-select" value={subjStatus} onChange={(e) => setSubjStatus(e.target.value)}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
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

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10, marginBottom: 10 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Topics ({subjTopics.length})
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <input
                className="filter-input"
                style={{ flex: '1 1 220px' }}
                placeholder="Add topic name..."
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
              />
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
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <span>{t.name}</span>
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

          <button type="submit" className="btn btn-primary">
            <CheckCircle2 size={15} /> {editingSubjectId ? 'Save Subject' : 'Add Subject'}
          </button>
        </form>

        <div style={{ display: 'grid', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
          {portalSubjects.map((s) => (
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
                <button type="button" className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => quickToggleSubjectStatus(s)}>
                  {s.status === 'draft' ? 'Publish' : 'Draft'}
                </button>
                <button type="button" className="btn btn-secondary" style={{ padding: '5px 8px' }} onClick={() => startEditSubject(s)} title="Edit Subject">
                  <Pencil size={14} color="#2563eb" />
                </button>
                {onDeleteSubjectConfig && !DEFAULT_UNIFIED_SUBJECTS.some((d) => d.id === s.id) && (
                  <button type="button" className="btn btn-secondary" style={{ padding: '5px 8px' }} onClick={() => onDeleteSubjectConfig(s.id)} title="Delete Subject">
                    <Trash2 size={14} color="#dc2626" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. AI DRAFT REVIEW QUEUE */}
      {pendingReviewQuestions.length > 0 && (
        <div className="quiz-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={20} color="#d97706" /> Review Queue ({pendingReviewQuestions.length})
            </h2>
          </div>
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
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => onApproveDraft(q.id, 'both')}
                  >
                    <CheckCircle2 size={13} /> Approve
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
        </div>
      )}

      {/* 3. STUDY NOTES PUBLISHER */}
      <div className="quiz-card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookOpen size={18} color="#059669" /> Publish Study Note
        </h2>
        <form onSubmit={handlePublishMaterial} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <input className="filter-input" placeholder="Note Title *" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} required />
            <select className="filter-select" value={matSubject} onChange={(e) => setMatSubject(e.target.value)}>
              {portalSubjects.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>
          <textarea
            className="filter-input"
            rows={3}
            placeholder="Write study note summary..."
            value={matContent}
            onChange={(e) => setMatContent(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>
            <Plus size={15} /> Publish Note
          </button>
        </form>
      </div>
    </div>
  );
}
