'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  FileText,
  FileUp,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  estimatePossibleQuestionCount,
  extractTextFromUploadedFile,
  generateQuizFromNotes,
  MAX_QUIZ_CAPACITY,
  SAMPLE_STUDY_NOTES,
} from '@/lib/notesToQuiz';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';
import { detectBatchDuplicates, revalidateParsedItem } from '@/lib/bulkQuestionParser';
import {
  applyGrammarFixToItem,
  evaluateBatchQuality,
  summarizeBatchQuality,
} from '@/lib/questionQualityCheck';

const EXAM_CHOICES = INDIAN_EXAMS.filter((e) => e.id !== 'all').map((e) => e.label);
const KEYS = ['A', 'B', 'C', 'D'];

export default function AdminNotesToQuiz({ onOpenManageAll }) {
  const { allAdminQuestions, portalSubjects, publishQuestionsInBatches } = useQuiz();
  const fileInputRef = useRef(null);

  // Target destination category before publishing to MCQ Practice & Mock Tests
  const [categoryMode, setCategoryMode] = useState('subject'); // 'subject' | 'state' | 'exam' | 'multiple'
  const [selectedSubject, setSelectedSubject] = useState(portalSubjects[0]?.name || 'General Knowledge');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [selectedState, setSelectedState] = useState(INDIAN_STATES[0]);
  const [selectedExam, setSelectedExam] = useState(EXAM_CHOICES[0]);

  // Step 1: PDF / Text Upload & Settings
  const [dragActive, setDragActive] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(null);
  const [fileMeta, setFileMeta] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [subjectFocus, setSubjectFocus] = useState('');
  const [autoFixGrammarOnGen, setAutoFixGrammarOnGen] = useState(true);

  // Step 2: Admin Review Queue (before publishing)
  const [stepView, setStepView] = useState('upload'); // 'upload' | 'review'
  const [genEngineMeta, setGenEngineMeta] = useState(null);
  const [reviewItems, setReviewItems] = useState([]);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  const availableTopics = useMemo(() => {
    const subj = portalSubjects.find((s) => s.name === selectedSubject);
    if (!subj?.topics?.length) return ['General'];
    return subj.topics.map((t) => (typeof t === 'string' ? t : t.name));
  }, [portalSubjects, selectedSubject]);

  const effectiveTopic = useMemo(() => {
    if (selectedTopic && selectedTopic !== 'All Topics' && availableTopics.includes(selectedTopic)) {
      return selectedTopic;
    }
    return availableTopics[0] || selectedSubject;
  }, [selectedTopic, availableTopics, selectedSubject]);

  const estimatedCapacity = noteText.trim().length >= 40 ? estimatePossibleQuestionCount(noteText) : 0;

  const qualitySummary = useMemo(() => summarizeBatchQuality(reviewItems), [reviewItems]);
  const selectedValidItems = useMemo(
    () => reviewItems.filter((it) => it.selected && it.status === 'valid'),
    [reviewItems]
  );

  function handleSubjectChange(nextSubj) {
    setSelectedSubject(nextSubj);
    setSelectedTopic('All Topics');
  }

  async function processUploadedFile(file) {
    if (!file) return;
    setErrorMsg('');
    setBannerMsg('');
    setExtracting(true);
    try {
      const res = await extractTextFromUploadedFile(file);
      setFileMeta({ fileName: res.fileName, pageCount: res.pageCount, wordCount: res.wordCount });
      setNoteText(res.text);
    } catch (err) {
      setErrorMsg(err.message || 'Could not extract text from uploaded file.');
    } finally {
      setExtracting(false);
    }
  }

  function evaluateReviewList(rawList) {
    const normalized = rawList.map((it, idx) => {
      const base = {
        tempId: it.tempId || it.id || `nq-${Date.now().toString(36)}-${idx}`,
        orderIndex: idx + 1,
        question: it.question || '',
        options: [0, 1, 2, 3].map((i) => it.options?.[i] || ''),
        correctIndex: it.correctIndex === null || it.correctIndex === undefined ? 0 : Number(it.correctIndex),
        explanation: it.explanation || '',
        selected: it.selected !== undefined ? it.selected : true,
      };
      const fixed = autoFixGrammarOnGen ? applyGrammarFixToItem(base) : base;
      return revalidateParsedItem(fixed);
    });
    const withDupes = detectBatchDuplicates(normalized, allAdminQuestions);
    const evaluated = evaluateBatchQuality(withDupes);
    return evaluated.map((it) => ({
      ...it,
      selected: it.cleanForAutoPost && !it.duplicateType,
    }));
  }

  async function handleGenerateForReview(e) {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMsg('');
    setBannerMsg('');
    if (!noteText.trim() || noteText.trim().length < 40) {
      setErrorMsg('Please upload a PDF/TXT notes file or paste at least 40 characters of study notes first.');
      return;
    }

    setGenerating(true);
    setGenProgress(null);
    try {
      const result = await generateQuizFromNotes({
        noteText,
        count: questionCount === 'auto' ? 'auto' : Math.min(MAX_QUIZ_CAPACITY, Number(questionCount) || 10),
        subjectFocus: subjectFocus.trim() || (categoryMode === 'state' ? selectedState : selectedSubject),
        difficulty,
        onProgress: (p) => setGenProgress(p),
      });
      const evaluated = evaluateReviewList(result.questions || []);
      setGenEngineMeta({
        engine: result.engine,
        provider: result.provider,
        count: evaluated.length,
      });
      setReviewItems(evaluated);
      setStepView('review');
    } catch (err) {
      setErrorMsg(err.message || 'Could not generate MCQs from these notes.');
    } finally {
      setGenerating(false);
      setGenProgress(null);
    }
  }

  function updateReviewItem(tempId, updater) {
    setReviewItems((prev) => {
      const updated = prev.map((it) => {
        if (it.tempId !== tempId) return it;
        const patched = typeof updater === 'function' ? updater(it) : { ...it, ...updater };
        return revalidateParsedItem(patched);
      });
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
  }

  function handleRemoveReviewItem(tempId) {
    setReviewItems((prev) => {
      const next = prev.filter((it) => it.tempId !== tempId);
      return evaluateBatchQuality(detectBatchDuplicates(next, allAdminQuestions));
    });
  }

  function handleFixAllGrammar() {
    setReviewItems((prev) => {
      const updated = prev.map((it) => revalidateParsedItem(applyGrammarFixToItem(it)));
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
    setBannerMsg('Applied Grammar, Punctuation & Capitalization fixes to all review cards.');
  }

  function buildTargetMeta() {
    const titlePrefix = fileMeta?.fileName ? `Notes (${fileMeta.fileName})` : 'Study Notes';
    if (categoryMode === 'state') {
      return {
        title: `${titlePrefix}: ${selectedState}`,
        categoryMode: 'state',
        mainCategory: 'State Special GK',
        subCategory: selectedState,
        subject: selectedState,
        topics: [selectedState],
        stateTag: selectedState,
        exam: 'State GK / PSC',
        selectedCategories: { mode: 'State-wise', state: selectedState, subject: 'State Special GK' },
      };
    }
    if (categoryMode === 'exam') {
      return {
        title: `${titlePrefix}: ${selectedExam}`,
        categoryMode: 'exam',
        mainCategory: selectedSubject,
        subCategory: effectiveTopic,
        subject: effectiveTopic,
        topics: [effectiveTopic],
        stateTag: '',
        exam: selectedExam,
        selectedCategories: { mode: 'Exam-wise', exam: selectedExam, subject: selectedSubject },
      };
    }
    if (categoryMode === 'multiple') {
      return {
        title: `${titlePrefix}: ${selectedSubject} • ${selectedState}`,
        categoryMode: 'multiple',
        mainCategory: selectedSubject,
        subCategory: effectiveTopic,
        subject: effectiveTopic,
        topics: [effectiveTopic],
        stateTag: selectedState,
        exam: selectedExam,
        selectedCategories: { mode: 'Multi-Tag', subject: selectedSubject, state: selectedState, exam: selectedExam },
      };
    }
    return {
      title: `${titlePrefix}: ${selectedSubject}`,
      categoryMode: 'subject',
      mainCategory: selectedSubject,
      subCategory: effectiveTopic,
      subject: effectiveTopic,
      topics: [effectiveTopic],
      stateTag: '',
      exam: 'Subject Practice',
      selectedCategories: { mode: 'Subject-wise', subject: selectedSubject, topics: [effectiveTopic] },
    };
  }

  async function handlePublishReviewed(mode = 'publish') {
    if (selectedValidItems.length === 0) {
      setErrorMsg('Please select at least 1 valid reviewed MCQ first.');
      return;
    }
    setPublishing(true);
    setErrorMsg('');
    setBannerMsg('');
    const meta = buildTargetMeta();
    try {
      const prepared = selectedValidItems.map((it) => ({
        ...it,
        difficulty,
        entryMethod: 'notes-converter',
      }));
      const { savedQuestions, failedQuestions } = await publishQuestionsInBatches({
        questions: prepared,
        batchMeta: {
          ...meta,
          totalDetected: reviewItems.length,
          needsReviewCount: reviewItems.filter((x) => !x.cleanForAutoPost).length,
        },
        mode,
      });

      const savedSet = new Set(savedQuestions.map((q) => q.question.trim().toLowerCase()));
      const remaining = reviewItems.filter((r) => !savedSet.has(r.question.trim().toLowerCase()));
      setReviewItems(remaining);
      setBannerMsg(
        mode === 'draft'
          ? `Saved ${savedQuestions.length} reviewed MCQ(s) as Draft.`
          : `Published ${savedQuestions.length} reviewed MCQ(s) into both MCQ Practice & Mock Tests!` +
              (failedQuestions.length > 0 ? ` (${failedQuestions.length} failed)` : '')
      );
      if (remaining.length === 0) {
        setStepView('upload');
        setNoteText('');
        setFileMeta(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to publish reviewed questions.');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* HEADER */}
      <div className="quiz-card" style={{ borderTop: '4px solid #2563eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Admin Studio &bull; GK India Academy
            </div>
            <h1 style={{ fontSize: '1.38rem', color: 'var(--text-strong)', margin: '2px 0 4px' }}>
              Notes-to-Quiz Converter (Upload &rarr; Review &rarr; Publish)
            </h1>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>
              Upload your PDF or text study notes to generate MCQs, answers &amp; explanations — review and edit every question before publishing to <strong>MCQ Practice</strong> and <strong>Mock Tests</strong>.
            </p>
          </div>

          <div className="mode-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`mode-btn ${stepView === 'upload' ? 'active' : ''}`}
              onClick={() => setStepView('upload')}
            >
              <Upload size={15} /> 1. Notes Input
            </button>
            <button
              type="button"
              className={`mode-btn ${stepView === 'review' ? 'active' : ''}`}
              disabled={reviewItems.length === 0}
              onClick={() => setStepView('review')}
            >
              <FileText size={15} /> 2. Review Queue ({reviewItems.length})
            </button>
            {onOpenManageAll && (
              <button type="button" className="btn btn-secondary" onClick={onOpenManageAll}>
                <Database size={15} /> Manage All
              </button>
            )}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 10, fontWeight: 700, fontSize: '0.88rem' }}>
          {errorMsg}
        </div>
      )}

      {bannerMsg && (
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', padding: 14, borderRadius: 10, fontWeight: 700, fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span><CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{bannerMsg}</span>
          {onOpenManageAll && (
            <button type="button" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={onOpenManageAll}>
              View in Manage All
            </button>
          )}
        </div>
      )}

      {/* VIEW 1: TARGET CATEGORY + PDF / TEXT NOTES UPLOAD */}
      {stepView === 'upload' && (
        <div className="quiz-card" style={{ display: 'grid', gap: 16 }}>
          {/* TRACK PICKER FOR PRACTICE & MOCK TESTS */}
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-strong)', marginBottom: 8 }}>
              Where should reviewed questions be published? (Auto-synced to MCQ Practice + Mock Tests)
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {[
                { id: 'subject', label: 'Subject-wise' },
                { id: 'state', label: 'State-wise' },
                { id: 'exam', label: 'Exam-wise' },
                { id: 'multiple', label: 'Multi-Tag (All 3)' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`btn ${categoryMode === m.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCategoryMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="admin-form-grid" style={{ padding: 12, borderRadius: 12, background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
              {(categoryMode === 'subject' || categoryMode === 'exam' || categoryMode === 'multiple') && (
                <>
                  <label className="admin-field">
                    <span>Subject</span>
                    <select className="filter-select" value={selectedSubject} onChange={(e) => handleSubjectChange(e.target.value)}>
                      {portalSubjects.map((s) => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Sub-subject / Topic</span>
                    <select className="filter-select" value={selectedTopic} onChange={(e) => setSelectedTopic(e.target.value)}>
                      <option value="All Topics">{availableTopics[0] || 'General'}</option>
                      {availableTopics.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {(categoryMode === 'state' || categoryMode === 'multiple') && (
                <label className="admin-field">
                  <span>State / Union Territory (All 36)</span>
                  <select className="filter-select" value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
                    <optgroup label="28 Indian States">
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </optgroup>
                    <optgroup label="8 Union Territories">
                      {INDIAN_UNION_TERRITORIES.map((ut) => (
                        <option key={ut} value={ut}>{ut}</option>
                      ))}
                    </optgroup>
                  </select>
                </label>
              )}

              {(categoryMode === 'exam' || categoryMode === 'multiple') && (
                <label className="admin-field">
                  <span>Examination</span>
                  <select className="filter-select" value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
                    {EXAM_CHOICES.map((ex) => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>

          {/* PDF / TEXT NOTES DROPZONE */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-strong)' }}>
                Upload Study Notes (PDF / TXT / MD) or Paste Text
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                  onClick={() => {
                    setFileMeta({ fileName: 'Sample Polity Notes.txt', pageCount: 1, wordCount: SAMPLE_STUDY_NOTES.split(/\s+/).length });
                    setNoteText(SAMPLE_STUDY_NOTES);
                    setErrorMsg('');
                  }}
                >
                  <Sparkles size={13} /> Load Sample Notes
                </button>
                {(noteText || fileMeta) && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 11px', fontSize: '0.78rem', color: '#dc2626' }}
                    onClick={() => {
                      setNoteText('');
                      setFileMeta(null);
                      setErrorMsg('');
                    }}
                  >
                    <Trash2 size={13} /> Clear
                  </button>
                )}
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer?.files?.[0];
                if (f) processUploadedFile(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              style={{
                border: `2px dashed ${dragActive ? '#2563eb' : 'var(--input-border)'}`,
                background: dragActive ? '#eff6ff' : 'var(--surface-soft)',
                borderRadius: 12,
                padding: '20px 14px',
                textAlign: 'center',
                cursor: 'pointer',
                marginBottom: 12,
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) processUploadedFile(chosen);
                  e.target.value = '';
                }}
              />
              {extracting ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#1d4ed8', fontWeight: 700 }}>
                  <Loader2 size={18} className="spin-icon" /> Extracting text from PDF pages...
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 4, justifyItems: 'center' }}>
                  <FileUp size={24} color="#2563eb" />
                  <div style={{ fontWeight: 800, color: 'var(--text-strong)', fontSize: '0.92rem' }}>
                    Click to Upload PDF / TXT Notes or Drag &amp; Drop Here
                  </div>
                  {fileMeta ? (
                    <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700 }}>
                      Loaded: {fileMeta.fileName} &bull; {fileMeta.pageCount} page(s) &bull; {fileMeta.wordCount.toLocaleString()} words
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      Supports PDFs up to 60 pages &bull; Generates MCQs for Admin review before publishing
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleGenerateForReview} style={{ display: 'grid', gap: 12 }}>
              <textarea
                className="filter-input"
                rows={7}
                style={{ width: '100%', padding: 12, lineHeight: 1.5 }}
                placeholder="Extracted PDF text appears here — or paste your study notes directly..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />

              <div className="admin-form-grid">
                <label className="admin-field">
                  <span>
                    Questions to Generate
                    {estimatedCapacity > 0 && ` • Possible: ~${estimatedCapacity}`}
                  </span>
                  <select
                    className="filter-select"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(e.target.value === 'auto' ? 'auto' : Number(e.target.value))}
                  >
                    <option value={5}>5 MCQs</option>
                    <option value={10}>10 MCQs</option>
                    <option value={15}>15 MCQs</option>
                    <option value={20}>20 MCQs</option>
                    <option value={30}>30 MCQs (Tier 1 • 30)</option>
                    <option value={40}>40 MCQs (Tier 2 • 40)</option>
                    <option value={50}>50 MCQs</option>
                    <option value="auto">Auto-Detect from Notes ({estimatedCapacity > 0 ? `~${estimatedCapacity}` : '< 100'})</option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Difficulty</span>
                  <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="Simple">Simple</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Optional Focus Instruction</span>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="e.g., Articles, Dates, Formulas"
                    value={subjectFocus}
                    onChange={(e) => setSubjectFocus(e.target.value)}
                  />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-body)' }}>
                  <input
                    type="checkbox"
                    checked={autoFixGrammarOnGen}
                    onChange={(e) => setAutoFixGrammarOnGen(e.target.checked)}
                  />
                  Auto-run Grammar, Accuracy &amp; Duplicate checks before review
                </label>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={generating || extracting || noteText.trim().length < 40}
                >
                  {generating ? (
                    <>
                      <Loader2 size={16} className="spin-icon" />{' '}
                      {genProgress
                        ? `Batch ${genProgress.batchIndex}/${genProgress.totalBatches} (${genProgress.collected}/${genProgress.target})...`
                        : 'Generating MCQs for Review...'}
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} /> Generate MCQs for Review
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW 2: ADMIN REVIEW QUEUE BEFORE PUBLISHING TO PRACTICE & MOCK TESTS */}
      {stepView === 'review' && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl">Generated</div>
              <div className="admin-kpi-val">{reviewItems.length}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #059669' }}>
              <div className="admin-kpi-lbl">Selected to Publish</div>
              <div className="admin-kpi-val" style={{ color: '#059669' }}>{selectedValidItems.length}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #f59e0b' }}>
              <div className="admin-kpi-lbl">Grammar Issues</div>
              <div className="admin-kpi-val" style={{ color: '#b45309' }}>{qualitySummary.grammarIssues}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #ef4444' }}>
              <div className="admin-kpi-lbl">Duplicates Flagged</div>
              <div className="admin-kpi-val" style={{ color: '#dc2626' }}>
                {reviewItems.filter((x) => Boolean(x.duplicateType)).length}
              </div>
            </div>
          </div>

          <div className="quiz-card" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStepView('upload')}>
                  <ArrowLeft size={15} /> Back to Notes
                </button>
                {qualitySummary.grammarFixable > 0 && (
                  <button type="button" className="btn btn-secondary" onClick={handleFixAllGrammar}>
                    <Sparkles size={14} /> Fix All Grammar ({qualitySummary.grammarFixable})
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setReviewItems((prev) =>
                      prev.map((it) => ({ ...it, selected: it.status === 'valid' && !it.duplicateType }))
                    )
                  }
                >
                  Select Unique Only
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#059669' }}
                  disabled={publishing || selectedValidItems.length === 0}
                  onClick={() => handlePublishReviewed('publish')}
                >
                  {publishing ? (
                    <><Loader2 size={15} className="spin-icon" /> Publishing...</>
                  ) : (
                    <><ShieldCheck size={15} /> Publish to Practice &amp; Mock Tests ({selectedValidItems.length})</>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={publishing || selectedValidItems.length === 0}
                  onClick={() => handlePublishReviewed('draft')}
                >
                  <Save size={15} /> Save Draft ({selectedValidItems.length})
                </button>
              </div>
            </div>

            {genEngineMeta && (
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Source Engine: <strong>{genEngineMeta.engine === 'ai' ? `AI (${genEngineMeta.provider})` : 'Smart Study-Note Extractor'}</strong> &bull; Target: <strong>{categoryMode === 'state' ? `State-wise (${selectedState})` : categoryMode === 'exam' ? `Exam-wise (${selectedExam})` : `${selectedSubject} › ${effectiveTopic}`}</strong>
              </div>
            )}
          </div>

          {reviewItems.map((item) => {
            const hasDupe = Boolean(item.duplicateType);
            return (
              <div
                key={item.tempId}
                className="quiz-card"
                style={{
                  padding: 18,
                  borderTop: `4px solid ${hasDupe ? '#ef4444' : item.status === 'valid' ? '#10b981' : '#f59e0b'}`,
                  display: 'grid',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 800, fontSize: '0.86rem' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(item.selected)}
                        onChange={(e) => updateReviewItem(item.tempId, { selected: e.target.checked })}
                      />
                      <span>Q#{item.orderIndex}</span>
                    </label>
                    {item.grammarCheck?.status === 'pass' ? (
                      <span className="q-pill" style={{ background: '#ecfdf5', color: '#065f46' }}>Grammar Clean</span>
                    ) : (
                      <span className="q-pill" style={{ background: '#fef3c7', color: '#92400e' }}>Grammar Fixable</span>
                    )}
                    <span className="q-pill" style={{ background: item.accuracyCheck?.status === 'fail' ? '#fef2f2' : '#eff6ff', color: item.accuracyCheck?.status === 'fail' ? '#991b1b' : '#1e40af' }}>
                      {item.accuracyCheck?.status === 'fail' ? item.accuracyCheck.issues[0] : 'Answer OK'}
                    </span>
                    {hasDupe && (
                      <span className="q-pill" style={{ background: '#fef2f2', color: '#991b1b' }}>
                        <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Duplicate in Bank/Batch
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {item.grammarCheck?.hasAutoFix && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                        onClick={() => updateReviewItem(item.tempId, (cur) => applyGrammarFixToItem(cur))}
                      >
                        <Sparkles size={12} /> Fix Grammar
                      </button>
                    )}
                    {item.accuracyCheck?.suggestedCorrectIndex !== null &&
                      item.accuracyCheck?.suggestedCorrectIndex !== undefined &&
                      item.accuracyCheck.suggestedCorrectIndex !== item.correctIndex && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '0.76rem', color: '#1d4ed8' }}
                          onClick={() => updateReviewItem(item.tempId, { correctIndex: item.accuracyCheck.suggestedCorrectIndex })}
                        >
                          Switch to Option {KEYS[item.accuracyCheck.suggestedCorrectIndex]}
                        </button>
                      )}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '0.76rem', color: '#dc2626' }}
                      onClick={() => handleRemoveReviewItem(item.tempId)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>

                <label className="admin-field">
                  <span>Question</span>
                  <input
                    className="filter-input"
                    value={item.question}
                    onChange={(e) => updateReviewItem(item.tempId, { question: e.target.value })}
                  />
                </label>

                <div className="options-grid">
                  {KEYS.map((letter, idx) => (
                    <label key={letter} className="admin-field">
                      <span>Option {letter}</span>
                      <input
                        className="filter-input"
                        value={item.options[idx] || ''}
                        onChange={(e) => {
                          const next = [...item.options];
                          next[idx] = e.target.value;
                          updateReviewItem(item.tempId, { options: next });
                        }}
                      />
                    </label>
                  ))}
                </div>

                <div className="admin-form-grid">
                  <label className="admin-field">
                    <span>Correct Answer</span>
                    <select
                      className="filter-select"
                      value={item.correctIndex === null ? '' : item.correctIndex}
                      onChange={(e) =>
                        updateReviewItem(item.tempId, {
                          correctIndex: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    >
                      <option value="">Select Answer</option>
                      {KEYS.map((letter, idx) => (
                        <option key={letter} value={idx}>Option {letter}</option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field" style={{ gridColumn: 'span 2' }}>
                    <span>Explanation (Optional)</span>
                    <input
                      className="filter-input"
                      placeholder="Optional explanation"
                      value={item.explanation}
                      onChange={(e) => updateReviewItem(item.tempId, { explanation: e.target.value })}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
