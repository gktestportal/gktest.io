'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  estimatePossibleQuestionCount,
  extractTextFromUploadedFile,
  generateQuizFromNotes,
  MAX_QUIZ_CAPACITY,
  SAMPLE_STUDY_NOTES,
} from '@/lib/notesToQuiz';
import { getCurrentUserRole, isPrivilegedRole, ROLE_CHANGED_EVENT } from '@/config/navigation';
import AdminNotesToQuiz from '@/components/AdminNotesToQuiz';

const KEYS = ['A', 'B', 'C', 'D'];

export default function NotesQuizPage() {
  const fileInputRef = useRef(null);
  const questionCardRefs = useRef([]);

  const [role, setRole] = useState('public');
  const [adminMode, setAdminMode] = useState(false);

  const [dragActive, setDragActive] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(null);
  const [fileMeta, setFileMeta] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Medium');
  const [subjectFocus, setSubjectFocus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [quizResult, setQuizResult] = useState(null);
  const [answersMap, setAnswersMap] = useState({});

  useEffect(() => {
    const syncRole = () => setRole(getCurrentUserRole());
    syncRole();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, []);

  const isAdmin = isPrivilegedRole(role);
  const estimatedCapacity = noteText.trim().length >= 40 ? estimatePossibleQuestionCount(noteText) : 0;
  const questions = quizResult?.questions || [];
  const attemptedCount = Object.keys(answersMap).length;
  const correctCount = questions.filter((q) => answersMap[q.id] === q.correctIndex).length;
  const wrongCount = Math.max(0, attemptedCount - correctCount);
  const accuracyPct = attemptedCount > 0 ? ((correctCount / attemptedCount) * 100).toFixed(1) : '0.0';
  const allCompleted = questions.length > 0 && attemptedCount >= questions.length;

  async function processUploadedFile(file) {
    if (!file) return;
    setErrorMsg('');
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

  async function handleGenerateQuiz(e) {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMsg('');
    if (!noteText.trim() || noteText.trim().length < 40) {
      setErrorMsg('Please upload a PDF/TXT notes file or paste at least 40 characters of notes first.');
      return;
    }

    setGenerating(true);
    setGenProgress(null);
    try {
      const result = await generateQuizFromNotes({
        noteText,
        count: questionCount === 'auto' ? 'auto' : Math.min(MAX_QUIZ_CAPACITY, Number(questionCount) || 10),
        subjectFocus: subjectFocus.trim(),
        difficulty,
        onProgress: (p) => setGenProgress(p),
      });
      setQuizResult(result);
      setAnswersMap({});
    } catch (err) {
      setErrorMsg(err.message || 'Failed to generate MCQs from notes.');
    } finally {
      setGenerating(false);
      setGenProgress(null);
    }
  }

  function handleSelectOption(qId, optIdx, cardIdx) {
    if (answersMap[qId] !== undefined) return;
    setAnswersMap((prev) => ({ ...prev, [qId]: optIdx }));

    setTimeout(() => {
      const nextEl = questionCardRefs.current[cardIdx + 1];
      if (nextEl && typeof nextEl.scrollIntoView === 'function') {
        nextEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 650);
  }

  function handleDownloadQuizSheet() {
    if (!questions.length) return;
    const lines = [
      `GK India Academy — Notes to Quiz Practice Sheet`,
      `Topic: ${subjectFocus || fileMeta?.fileName || 'Uploaded Study Notes'}`,
      `Generated: ${new Date().toLocaleString()}`,
      '',
    ];
    questions.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question}`);
      q.options.forEach((opt, oi) => {
        lines.push(`   ${KEYS[oi]}) ${opt}`);
      });
      lines.push(`   Answer: ${KEYS[q.correctIndex]} (${q.options[q.correctIndex]})`);
      if (q.explanation) lines.push(`   Explanation: ${q.explanation}`);
      lines.push('');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gk-india-notes-quiz-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleResetNotes() {
    setFileMeta(null);
    setNoteText('');
    setQuizResult(null);
    setAnswersMap({});
    setErrorMsg('');
  }

  return (
    <section style={{ padding: '8px 4px 42px', maxWidth: 1020, margin: '0 auto' }}>
      {/* ADMIN-ONLY MODE BAR (Hidden from ordinary users; Admins can switch to Review & Publish to Site) */}
      {isAdmin && (
        <div
          className="quiz-card"
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            border: '1.5px solid #f59e0b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-strong)' }}>
            <ShieldCheck size={18} color="#d97706" />
            Admin Controls: Choose personal practice or review &amp; post questions to the site
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${!adminMode ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
              onClick={() => setAdminMode(false)}
            >
              Student Quiz View
            </button>
            <button
              type="button"
              className={`btn ${adminMode ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '7px 14px', fontSize: '0.82rem', background: adminMode ? '#059669' : undefined }}
              onClick={() => setAdminMode(true)}
            >
              Admin: Review &amp; Post to Site
            </button>
          </div>
        </div>
      )}

      {/* ADMIN-EXCLUSIVE REVIEW & POST WORKSPACE */}
      {isAdmin && adminMode ? (
        <AdminNotesToQuiz />
      ) : (
        <>
          {/* HERO FOR BOTH USERS & ADMINS (SELF-PRACTICE FROM OWN NOTES ONLY) */}
          <div className="hero-banner" style={{ marginBottom: 18 }}>
            <div className="hero-tag" style={{ marginBottom: 10 }}>
              NOTES TO QUIZ CONVERTER
            </div>
            <h1 style={{ fontSize: 'clamp(1.45rem, 3vw, 2.05rem)', margin: '0 0 8px' }}>
              Turn PDF Study Notes into Instant Practice MCQs
            </h1>
            <p style={{ margin: 0, maxWidth: 680, opacity: 0.94 }}>
              Upload your PDF or text notes to generate MCQs, correct answers, and explanations for your personal practice right here.
            </p>
          </div>

          {/* STEP 1: PDF UPLOAD & NOTES INPUT */}
          <div className="quiz-card" style={{ marginBottom: 20, borderTop: '4px solid #2563eb' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', color: 'var(--navy)', margin: 0 }}>1. Upload PDF Notes or Paste Text</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Supports text-based PDFs (up to 60 pages), `.txt`, `.md`, or pasted study notes.
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                  onClick={() => {
                    setFileMeta({ fileName: 'Sample Indian Polity Notes.txt', pageCount: 1, wordCount: SAMPLE_STUDY_NOTES.split(/\s+/).length });
                    setNoteText(SAMPLE_STUDY_NOTES);
                    setSubjectFocus('Indian Studies & Politics');
                    setErrorMsg('');
                  }}
                >
                  <Sparkles size={14} /> Load Sample Notes
                </button>
                {(noteText || fileMeta) && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: '0.82rem', color: '#dc2626' }}
                    onClick={handleResetNotes}
                  >
                    <Trash2 size={14} /> Clear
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
                const dropped = e.dataTransfer?.files?.[0];
                if (dropped) processUploadedFile(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
              }}
              style={{
                border: `2px dashed ${dragActive ? '#2563eb' : 'var(--border)'}`,
                background: dragActive ? '#eff6ff' : 'var(--surface-soft)',
                borderRadius: 12,
                padding: '22px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                marginBottom: 14,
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
                <div style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
                  <FileUp size={26} color="#2563eb" />
                  <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: '0.94rem' }}>
                    Click to Upload PDF / TXT Notes or Drag &amp; Drop Here
                  </div>
                  {fileMeta ? (
                    <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700 }}>
                      Loaded: {fileMeta.fileName} &bull; {fileMeta.pageCount} page(s) &bull; {fileMeta.wordCount.toLocaleString()} words
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                      Your PDF is processed privately right inside your browser
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleGenerateQuiz} style={{ display: 'grid', gap: 12 }}>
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
                    Questions Count
                    {estimatedCapacity > 0 && ` • Possible: ~${estimatedCapacity}`}
                  </span>
                  <select
                    className="filter-select"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(e.target.value === 'auto' ? 'auto' : Number(e.target.value))}
                  >
                    <option value={5}>5 MCQs (Quick)</option>
                    <option value={10}>10 MCQs (Standard)</option>
                    <option value={15}>15 MCQs</option>
                    <option value={20}>20 MCQs</option>
                    <option value={30}>30 MCQs (Tier 1 • 30)</option>
                    <option value={40}>40 MCQs (Tier 2 • 40)</option>
                    <option value={50}>50 MCQs (Half-Century)</option>
                    <option value="auto">
                      Auto-Detect from Notes ({estimatedCapacity > 0 ? `Up to ${estimatedCapacity}` : '< 100'})
                    </option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Difficulty Level</span>
                  <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="Simple">Simple</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Topic Label (Optional)</span>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="e.g., Indian Polity, Biology, History"
                    value={subjectFocus}
                    onChange={(e) => setSubjectFocus(e.target.value)}
                  />
                </label>
              </div>

              {errorMsg && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 12, borderRadius: 10, fontSize: '0.88rem', fontWeight: 700 }}>
                  {errorMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={generating || extracting || noteText.trim().length < 20}
                  style={{ padding: '11px 22px', fontSize: '0.96rem' }}
                >
                  {generating ? (
                    <>
                      <Loader2 size={17} className="spin-icon" />{' '}
                      {genProgress
                        ? `Batch ${genProgress.batchIndex}/${genProgress.totalBatches} (${genProgress.collected}/${genProgress.target} MCQs)...`
                        : 'Generating MCQs & Explanations...'}
                    </>
                  ) : (
                    <><Sparkles size={17} /> Generate Quiz MCQs</>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* STEP 2: INTERACTIVE SELF-PRACTICE QUIZ ARENA */}
          {questions.length > 0 && (
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="quiz-card" style={{ borderTop: '4px solid #059669' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase' }}>
                      {quizResult.engine === 'ai'
                        ? `AI Notes Quiz (${quizResult.provider?.toUpperCase()})`
                        : 'Smart Study-Note Quiz Builder'}
                    </div>
                    <h2 style={{ fontSize: '1.2rem', color: 'var(--navy)', margin: '2px 0 4px' }}>
                      Personal Practice Quiz ({questions.length} MCQs)
                    </h2>
                    <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      Attempted: <strong>{attemptedCount}/{questions.length}</strong> &bull; Correct: <strong style={{ color: '#059669' }}>{correctCount}</strong> &bull; Wrong: <strong style={{ color: '#dc2626' }}>{wrongCount}</strong> &bull; Accuracy: <strong>{accuracyPct}%</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setAnswersMap({})}>
                      <RefreshCw size={15} /> Reset Answers
                    </button>
                    <button type="button" className="btn btn-gold" onClick={handleDownloadQuizSheet}>
                      <Download size={15} /> Download Quiz &amp; Key
                    </button>
                  </div>
                </div>
              </div>

              {questions.map((qItem, idx) => {
                const chosen = answersMap[qItem.id];
                const isAnswered = chosen !== undefined;
                const isCorrect = chosen === qItem.correctIndex;
                return (
                  <div
                    key={qItem.id}
                    ref={(el) => {
                      questionCardRefs.current[idx] = el;
                    }}
                    className="quiz-card"
                    style={{ padding: 20 }}
                  >
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
                      <span className="q-pill subj">Q{idx + 1}</span>
                      <span className="q-pill exam">{qItem.subject || 'Study Notes'}</span>
                    </div>

                    <h3 style={{ fontSize: '1.06rem', color: 'var(--navy)', margin: '0 0 14px', lineHeight: 1.5 }}>
                      {qItem.question}
                    </h3>

                    <div className="options-grid">
                      {qItem.options.map((opt, optIdx) => {
                        let cls = 'opt-btn';
                        if (isAnswered) {
                          if (optIdx === qItem.correctIndex) cls += ' correct';
                          else if (optIdx === chosen) cls += ' wrong';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            className={cls}
                            disabled={isAnswered}
                            onClick={() => handleSelectOption(qItem.id, optIdx, idx)}
                          >
                            <span className="opt-key">{KEYS[optIdx]}</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className="explanation-box"
                        style={{
                          marginTop: 12,
                          background: isCorrect ? 'var(--green-soft)' : 'var(--red-soft)',
                          borderLeftColor: isCorrect ? '#10b981' : '#ef4444',
                          color: 'var(--text)',
                        }}
                      >
                        <div style={{ fontWeight: 800, marginBottom: 4 }}>
                          {isCorrect
                            ? 'Correct Answer!'
                            : `Incorrect — Correct Option is ${KEYS[qItem.correctIndex]} (${qItem.options[qItem.correctIndex]})`}
                        </div>
                        {qItem.explanation && <div>{qItem.explanation}</div>}
                      </div>
                    )}
                  </div>
                );
              })}

              {allCompleted && (
                <div className="quiz-card" style={{ textAlign: 'center', borderTop: '4px solid #fbbf24', padding: 24 }}>
                  <CheckCircle2 size={32} color="#059669" style={{ marginBottom: 8 }} />
                  <h3 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>
                    Notes Quiz Complete! Score: {correctCount} / {questions.length} ({accuracyPct}%)
                  </h3>
                  <p style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: '0.9rem' }}>
                    Download your MCQs &amp; Answer Key for offline revision or reset answers to practice again.
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-primary" onClick={() => setAnswersMap({})}>
                      <RefreshCw size={15} /> Practice Again
                    </button>
                    <button type="button" className="btn btn-gold" onClick={handleDownloadQuizSheet}>
                      <Download size={15} /> Download Quiz &amp; Key
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
