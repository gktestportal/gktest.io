'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Database,
  FilePlus2,
  GraduationCap,
  Layers,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
  matchQuestionExam,
  matchQuestionState,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { runFullQuestionCheck } from '@/lib/questionQualityCheck';

const EXAM_FILTER_LIST = INDIAN_EXAMS.map((e) => e.label);
const ITEMS_PER_PAGE = 25;

export default function AdminManageQuestions({ onOpenBulkImport, onOpenSingleAdd }) {
  const {
    allAdminQuestions,
    portalSubjects,
    customQuestions,
    updateCustomQuestion,
    deleteCustomQuestion,
    deleteQuestionsBlock,
  } = useQuiz();

  const [trackFilter, setTrackFilter] = useState('all'); // 'all' | 'subject' | 'state' | 'exam'
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all'); // 'all' | 'single' | 'bulk' | 'ai' | 'starter'
  const [subjectFilter, setSubjectFilter] = useState('All Subjects');
  const [topicFilter, setTopicFilter] = useState('All Topics');
  const [stateFilter, setStateFilter] = useState('All States & UTs');
  const [examFilter, setExamFilter] = useState('All Indian Exams');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'approved' | 'draft' | 'pending'
  const [pageIdx, setPageIdx] = useState(0);

  const [editingQuestion, setEditingQuestion] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');

  const customIds = useMemo(() => new Set(customQuestions.map((q) => q.id)), [customQuestions]);

  const availableTopics = useMemo(() => {
    if (subjectFilter === 'All Subjects') {
      const set = new Set();
      portalSubjects.forEach((s) => (s.topics || []).forEach((t) => set.add(typeof t === 'string' ? t : t.name)));
      return Array.from(set);
    }
    const subj = portalSubjects.find((s) => s.name === subjectFilter);
    return (subj?.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
  }, [portalSubjects, subjectFilter]);

  const filtered = useMemo(() => {
    return allAdminQuestions.filter((q) => {
      const isCustom = customIds.has(q.id);
      const method =
        q.entryMethod ||
        (q.source === 'bulk' ? 'bulk' : q.source === 'ai' || q.generatedBy ? 'ai' : isCustom ? 'single' : 'starter');
      if (methodFilter !== 'all' && method !== methodFilter) return false;

      if (trackFilter === 'state') {
        if (!matchQuestionState(q, stateFilter)) return false;
      } else if (trackFilter === 'exam') {
        if (examFilter === 'All Indian Exams') {
          if (!q.exam || q.exam === 'Subject Practice' || q.exam === 'General Practice' || q.exam === 'All Exams') {
            return false;
          }
        } else if (!matchQuestionExam(q, examFilter)) {
          return false;
        }
      } else if (trackFilter === 'subject') {
        if (subjectFilter !== 'All Subjects' && q.mainCategory !== subjectFilter && q.subject !== subjectFilter) {
          return false;
        }
        if (topicFilter !== 'All Topics') {
          const hasTopic =
            q.subCategory === topicFilter ||
            q.subject === topicFilter ||
            (Array.isArray(q.topics) && q.topics.includes(topicFilter));
          if (!hasTopic) return false;
        }
      } else {
        if (subjectFilter !== 'All Subjects' && q.mainCategory !== subjectFilter && q.subject !== subjectFilter) {
          return false;
        }
        if (topicFilter !== 'All Topics') {
          const hasTopic =
            q.subCategory === topicFilter ||
            q.subject === topicFilter ||
            (Array.isArray(q.topics) && q.topics.includes(topicFilter));
          if (!hasTopic) return false;
        }
      }

      const st = q.approvalStatus || 'approved';
      if (statusFilter !== 'all' && st !== statusFilter) return false;

      if (search.trim()) {
        const s = search.trim().toLowerCase();
        const hay = `${q.question} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.stateTag || ''} ${q.exam || ''} ${q.explanation || ''}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [
    allAdminQuestions,
    customIds,
    trackFilter,
    methodFilter,
    subjectFilter,
    topicFilter,
    stateFilter,
    examFilter,
    statusFilter,
    search,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const pageItems = filtered.slice(safePage * ITEMS_PER_PAGE, (safePage + 1) * ITEMS_PER_PAGE);

  const summaryCounts = useMemo(() => {
    let single = 0;
    let bulk = 0;
    let draft = 0;
    let published = 0;
    for (const q of allAdminQuestions) {
      const isCustom = customIds.has(q.id);
      const m =
        q.entryMethod ||
        (q.source === 'bulk' ? 'bulk' : q.source === 'ai' || q.generatedBy ? 'ai' : isCustom ? 'single' : 'starter');
      if (m === 'single') single++;
      if (m === 'bulk') bulk++;
      if (q.approvalStatus === 'draft') draft++;
      if ((q.approvalStatus || 'approved') === 'approved') published++;
    }
    return { total: allAdminQuestions.length, single, bulk, draft, published };
  }, [allAdminQuestions, customIds]);

  const editQualityReport = useMemo(() => {
    if (!editingQuestion) return null;
    const comparePool = allAdminQuestions.filter((q) => q.id !== editingQuestion.id);
    return runFullQuestionCheck(editingQuestion, comparePool);
  }, [editingQuestion, allAdminQuestions]);

  function handleResetFilters() {
    setTrackFilter('all');
    setSearch('');
    setMethodFilter('all');
    setSubjectFilter('All Subjects');
    setTopicFilter('All Topics');
    setStateFilter('All States & UTs');
    setExamFilter('All Indian Exams');
    setStatusFilter('all');
    setPageIdx(0);
  }

  function handleTogglePublishStatus(q) {
    const nextStatus = q.approvalStatus === 'approved' ? 'draft' : 'approved';
    updateCustomQuestion(q.id, { approvalStatus: nextStatus });
    setBannerMsg(`Question updated to ${nextStatus === 'approved' ? 'Published' : 'Draft'}.`);
    setTimeout(() => setBannerMsg(''), 2500);
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingQuestion || !editingQuestion.question.trim()) return;
    const finalQ = editQualityReport?.grammar?.hasAutoFix
      ? editQualityReport.grammar.fixed.question || editingQuestion.question.trim()
      : editingQuestion.question.trim();
    const finalOpts = editQualityReport?.grammar?.hasAutoFix
      ? [0, 1, 2, 3].map((i) => editQualityReport.grammar.fixed.options[i] || String(editingQuestion.options?.[i] || '').trim())
      : [0, 1, 2, 3].map((i) => String(editingQuestion.options?.[i] || '').trim());
    const finalExp = editingQuestion.explanation?.trim()
      ? (editQualityReport?.grammar?.hasAutoFix && editQualityReport.grammar.fixed.explanation) || editingQuestion.explanation.trim()
      : '';

    updateCustomQuestion(editingQuestion.id, {
      question: finalQ,
      options: finalOpts,
      correctIndex: Number(editingQuestion.correctIndex || 0),
      explanation: finalExp,
      mainCategory: editingQuestion.mainCategory,
      subCategory: editingQuestion.subCategory,
      subject: editingQuestion.subCategory || editingQuestion.mainCategory,
      stateTag: editingQuestion.stateTag || '',
      exam: editingQuestion.exam || 'Subject Practice',
      approvalStatus: editingQuestion.approvalStatus || 'approved',
    });
    setEditingQuestion(null);
    setBannerMsg('Question quality-checked, updated, and synced.');
    setTimeout(() => setBannerMsg(''), 2500);
  }

  function handleConfirmDelete(id) {
    deleteCustomQuestion(id);
    setConfirmDeleteId(null);
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    setBannerMsg('Question deleted.');
    setTimeout(() => setBannerMsg(''), 2500);
  }

  function toggleSelectQuestion(id) {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleSelectPageToggle() {
    setConfirmBulkDelete(false);
    const pageIds = pageItems.map((q) => q.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }

  function handleConfirmBulkDelete() {
    const count = deleteQuestionsBlock(selectedIds);
    setSelectedIds([]);
    setConfirmBulkDelete(false);
    setBannerMsg(`Deleted ${count} selected question(s) from database.`);
    setTimeout(() => setBannerMsg(''), 3000);
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* HEADER + COMPACT STATS */}
      <div className="quiz-card" style={{ borderTop: '4px solid #0f2744' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h1 style={{ fontSize: '1.35rem', color: '#0f2744', margin: '0 0 4px' }}>
              Manage All Questions ({filtered.length})
            </h1>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
              Subject-wise, State-wise &amp; Exam-wise MCQs from Single Add and Bulk Import.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {onOpenSingleAdd && (
              <button type="button" className="btn btn-secondary" onClick={onOpenSingleAdd}>
                <FilePlus2 size={15} /> Add Single MCQ
              </button>
            )}
            {onOpenBulkImport && (
              <button type="button" className="btn btn-primary" onClick={onOpenBulkImport}>
                <Upload size={15} /> Bulk Import
              </button>
            )}
          </div>
        </div>

        <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
          <div className="admin-kpi-card">
            <div className="admin-kpi-lbl"><Database size={12} /> Total Bank</div>
            <div className="admin-kpi-val">{summaryCounts.total}</div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-lbl">Published</div>
            <div className="admin-kpi-val" style={{ color: '#059669' }}>{summaryCounts.published}</div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-lbl">Drafts</div>
            <div className="admin-kpi-val" style={{ color: '#1d4ed8' }}>{summaryCounts.draft}</div>
          </div>
          <div className="admin-kpi-card">
            <div className="admin-kpi-lbl">Single / Bulk</div>
            <div className="admin-kpi-val">{summaryCounts.single} / {summaryCounts.bulk}</div>
          </div>
        </div>
      </div>

      {bannerMsg && (
        <div style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', padding: 12, borderRadius: 10, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={16} />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* INLINE EDIT CARD WITH AUTO QUALITY CHECKS */}
      {editingQuestion && (
        <div className="quiz-card" style={{ border: '2px solid #2563eb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: '1.12rem', color: '#0f2744', margin: 0 }}>Edit Question</h2>
            <button type="button" className="btn btn-secondary" onClick={() => setEditingQuestion(null)}>
              Cancel
            </button>
          </div>
          <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 10 }}>
            <div className="admin-form-grid">
              <select
                className="filter-select"
                value={editingQuestion.mainCategory}
                onChange={(e) => {
                  const subj = portalSubjects.find((s) => s.name === e.target.value);
                  const firstTopic = subj?.topics?.[0];
                  setEditingQuestion((prev) => ({
                    ...prev,
                    mainCategory: e.target.value,
                    subCategory: firstTopic ? (typeof firstTopic === 'string' ? firstTopic : firstTopic.name) : '',
                  }));
                }}
              >
                {portalSubjects.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
              <input
                className="filter-input"
                placeholder="Sub-subject / Topic"
                value={editingQuestion.subCategory || ''}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, subCategory: e.target.value }))}
              />
              <select
                className="filter-select"
                value={editingQuestion.stateTag || ''}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, stateTag: e.target.value }))}
              >
                <option value="">No State Tag</option>
                {[...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <select
                className="filter-select"
                value={editingQuestion.approvalStatus || 'approved'}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, approvalStatus: e.target.value }))}
              >
                <option value="approved">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <input
              className="filter-input"
              value={editingQuestion.question}
              onChange={(e) => setEditingQuestion((p) => ({ ...p, question: e.target.value }))}
              required
            />
            <div className="options-grid">
              {[0, 1, 2, 3].map((idx) => (
                <input
                  key={idx}
                  className="filter-input"
                  value={editingQuestion.options?.[idx] || ''}
                  placeholder={`Option ${['A', 'B', 'C', 'D'][idx]}`}
                  onChange={(e) => {
                    const nextOpts = [...(editingQuestion.options || ['', '', '', ''])];
                    nextOpts[idx] = e.target.value;
                    setEditingQuestion((p) => ({ ...p, options: nextOpts }));
                  }}
                  required
                />
              ))}
            </div>
            <div className="admin-form-grid">
              <select
                className="filter-select"
                value={Number(editingQuestion.correctIndex || 0)}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, correctIndex: Number(e.target.value) }))}
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <select
                className="filter-select"
                value={EXAM_FILTER_LIST.includes(editingQuestion.exam) ? editingQuestion.exam : ''}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, exam: e.target.value || 'Subject Practice' }))}
              >
                <option value="">General / Subject Practice</option>
                {INDIAN_EXAMS.filter((ex) => ex.id !== 'all').map((ex) => (
                  <option key={ex.id} value={ex.label}>{ex.label}</option>
                ))}
              </select>
              <input
                className="filter-input"
                placeholder="Explanation (Optional)"
                value={editingQuestion.explanation || ''}
                onChange={(e) => setEditingQuestion((p) => ({ ...p, explanation: e.target.value }))}
              />
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>

            {editQualityReport && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: '0.78rem', paddingTop: 4 }}>
                <span className="q-pill" style={{ background: editQualityReport.grammar.status === 'pass' ? '#ecfdf5' : '#fef3c7', color: editQualityReport.grammar.status === 'pass' ? '#065f46' : '#92400e' }}>
                  Grammar: {editQualityReport.grammar.status === 'pass' ? 'Clean' : 'Auto-fixable on save'}
                </span>
                <span className="q-pill" style={{ background: editQualityReport.accuracy.status === 'fail' ? '#fef2f2' : '#ecfdf5', color: editQualityReport.accuracy.status === 'fail' ? '#991b1b' : '#065f46' }}>
                  Answer: {editQualityReport.accuracy.status === 'fail' ? editQualityReport.accuracy.issues[0] : 'OK'}
                </span>
                {editQualityReport.duplicate.status === 'duplicate' && (
                  <span className="q-pill" style={{ background: '#fef2f2', color: '#991b1b' }}>
                    <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Duplicate Question Warning
                  </span>
                )}
                {editQualityReport.grammar.hasAutoFix && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() =>
                      setEditingQuestion((p) => ({
                        ...p,
                        question: editQualityReport.grammar.fixed.question || p.question,
                        options: editQualityReport.grammar.fixed.options,
                        explanation: p.explanation ? editQualityReport.grammar.fixed.explanation : p.explanation,
                      }))
                    }
                  >
                    <Sparkles size={12} /> Fix Grammar
                  </button>
                )}
              </div>
            )}
          </form>
        </div>
      )}

      {/* CLEAN TRACK TABS + FOCUSED FILTERS */}
      <div className="quiz-card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {[
            { id: 'all', label: 'All Questions', icon: <Database size={14} /> },
            { id: 'subject', label: 'Subject-wise', icon: <BookOpen size={14} /> },
            { id: 'state', label: 'State-wise', icon: <MapPin size={14} /> },
            { id: 'exam', label: 'Exam-wise', icon: <GraduationCap size={14} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn ${trackFilter === t.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '7px 14px', fontSize: '0.84rem' }}
              onClick={() => {
                setTrackFilter(t.id);
                setPageIdx(0);
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="admin-form-grid" style={{ marginBottom: 16 }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: 13, color: '#64748b' }} />
            <input
              className="filter-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search question or topic..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPageIdx(0);
              }}
            />
          </div>

          {(trackFilter === 'all' || trackFilter === 'subject') && (
            <>
              <select
                className="filter-select"
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setTopicFilter('All Topics');
                  setPageIdx(0);
                }}
              >
                <option value="All Subjects">All Subjects</option>
                {portalSubjects.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>

              <select
                className="filter-select"
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value);
                  setPageIdx(0);
                }}
              >
                <option value="All Topics">All Topics</option>
                {availableTopics.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </>
          )}

          {trackFilter === 'state' && (
            <select
              className="filter-select"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPageIdx(0);
              }}
            >
              <option value="All States & UTs">All States &amp; UTs (36)</option>
              {[...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES].map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          )}

          {trackFilter === 'exam' && (
            <select
              className="filter-select"
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value);
                setPageIdx(0);
              }}
            >
              {EXAM_FILTER_LIST.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
          )}

          <select
            className="filter-select"
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPageIdx(0);
            }}
          >
            <option value="all">All Sources</option>
            <option value="single">Single Add ({summaryCounts.single})</option>
            <option value="bulk">Bulk Import ({summaryCounts.bulk})</option>
            <option value="ai">AI Studio</option>
            <option value="starter">Starter Bank</option>
          </select>

          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageIdx(0);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="approved">Published</option>
            <option value="draft">Draft</option>
            <option value="pending">Pending</option>
          </select>

          <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        {/* MULTI-SELECT BLOCK DELETE BAR */}
        {filtered.length > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              padding: '10px 12px',
              marginBottom: 14,
              borderRadius: 10,
              background: selectedIds.length > 0 ? '#fef2f2' : '#f8fafc',
              border: `1px solid ${selectedIds.length > 0 ? '#fecaca' : '#e2e8f0'}`,
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.78rem' }} onClick={handleSelectPageToggle}>
                {pageItems.length > 0 && pageItems.every((q) => selectedIds.includes(q.id))
                  ? `Unselect Page (${pageItems.length})`
                  : `Select Page (${pageItems.length})`}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                onClick={() => {
                  setConfirmBulkDelete(false);
                  setSelectedIds(filtered.map((q) => q.id));
                }}
              >
                Select All Filtered ({filtered.length})
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                  onClick={() => {
                    setSelectedIds([]);
                    setConfirmBulkDelete(false);
                  }}
                >
                  Clear ({selectedIds.length})
                </button>
              )}
            </div>

            {selectedIds.length > 0 && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {confirmBulkDelete ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#dc2626' }}
                      onClick={handleConfirmBulkDelete}
                    >
                      Confirm Delete Selected ({selectedIds.length})
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                      onClick={() => setConfirmBulkDelete(false)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem', background: '#dc2626' }}
                    onClick={() => setConfirmBulkDelete(true)}
                  >
                    <Trash2 size={14} /> Delete Selected Block ({selectedIds.length})
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* QUESTION LIST */}
        {pageItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
            No questions matched the selected filters.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {pageItems.map((q) => {
              const isCustom = customIds.has(q.id);
              const method =
                q.entryMethod ||
                (q.source === 'bulk' ? 'bulk' : q.source === 'ai' || q.generatedBy ? 'ai' : isCustom ? 'single' : 'starter');
              const isDraft = q.approvalStatus === 'draft';
              return (
                <div
                  key={q.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 420px', minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6, alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(q.id)}
                        onChange={() => toggleSelectQuestion(q.id)}
                        aria-label={`Select question ${q.question}`}
                        style={{ width: 16, height: 16, cursor: 'pointer' }}
                      />
                      <span
                        className="q-pill"
                        style={{
                          background: isDraft ? '#eff6ff' : '#ecfdf5',
                          color: isDraft ? '#1d4ed8' : '#065f46',
                          border: `1px solid ${isDraft ? '#bfdbfe' : '#a7f3d0'}`,
                        }}
                      >
                        {isDraft ? 'Draft' : q.approvalStatus === 'pending' ? 'Pending' : 'Published'}
                      </span>
                      <span className="q-pill subj">
                        {method === 'bulk' ? 'Bulk Import' : method === 'single' ? 'Single Add' : method === 'ai' ? 'AI Studio' : 'Starter'}
                      </span>
                      <span className="q-pill exam">{q.mainCategory || q.subject} › {q.subCategory || q.subject}</span>
                      {q.stateTag && <span className="q-pill diff">{q.stateTag}</span>}
                      {q.exam && q.exam !== 'All Exams' && q.exam !== 'Subject Practice' && q.exam !== 'General Practice' && (
                        <span className="q-pill diff">{q.exam}</span>
                      )}
                    </div>

                    <div style={{ fontWeight: 700, color: '#0f2744', marginBottom: 6 }}>{q.question}</div>

                    <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                      Correct: <strong>{['A', 'B', 'C', 'D'][q.correctIndex]}. {q.options?.[q.correctIndex]}</strong>
                      {q.explanation ? ` — ${q.explanation}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                      onClick={() => handleTogglePublishStatus(q)}
                    >
                      <Layers size={13} /> {isDraft ? 'Publish' : 'Set Draft'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                      onClick={() =>
                        setEditingQuestion({
                          ...q,
                          options: [0, 1, 2, 3].map((i) => q.options?.[i] || ''),
                        })
                      }
                      aria-label="Edit question"
                    >
                      <Pencil size={13} color="#2563eb" /> Edit
                    </button>

                    {confirmDeleteId === q.id ? (
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '6px 10px', fontSize: '0.76rem', background: '#dc2626' }}
                          onClick={() => handleConfirmDelete(q.id)}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', color: '#dc2626' }}
                        onClick={() => setConfirmDeleteId(q.id)}
                        aria-label="Delete question"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 18 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={safePage <= 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            >
              Prev
            </button>
            <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#334155' }}>
              Page {safePage + 1} of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
