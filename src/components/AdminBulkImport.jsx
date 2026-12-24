'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  ClipboardPaste,
  CopyCheck,
  Database,
  FileText,
  History,
  Layers,
  Loader2,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  BULK_SAMPLE_INPUT,
  detectBatchDuplicates,
  parseBulkQuestions,
  revalidateParsedItem,
  summarizeParsedBatch,
} from '@/lib/bulkQuestionParser';
import {
  applyGrammarFixToItem,
  evaluateBatchQuality,
  restoreOriginalItem,
  summarizeBatchQuality,
} from '@/lib/questionQualityCheck';
import { verifyQuestionsWithAI } from '@/lib/aiProviders';
import { DIFFICULTY_LEVELS } from '@/data/questions';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '@/data/premiumResources';
import { useQuiz } from '@/context/QuizContext';

const EXAM_CHOICES = INDIAN_EXAMS.filter((e) => e.id !== 'all').map((e) => e.label);

const CARDS_PER_PAGE = 25;

export default function AdminBulkImport({ onOpenManageAll }) {
  const {
    allAdminQuestions,
    portalSubjects,
    importHistory,
    publishQuestionsInBatches,
    deleteImportBatchAndQuestions,
  } = useQuiz();

  const [subView, setSubView] = useState('editor'); // 'editor' | 'preview' | 'history'
  const [confirmDeleteBatchId, setConfirmDeleteBatchId] = useState(null);
  const [batchTitle, setBatchTitle] = useState('');
  const [categoryMode, setCategoryMode] = useState('subject'); // 'subject' | 'state' | 'exam' | 'multiple'

  // Dynamic category selections
  const [selectedSubject, setSelectedSubject] = useState(portalSubjects[0]?.name || 'General Knowledge');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [selectedMultiTopics, setSelectedMultiTopics] = useState([]);
  const [selectedState, setSelectedState] = useState(INDIAN_STATES[0]);
  const [selectedExam, setSelectedExam] = useState(EXAM_CHOICES[0]);
  const [selectedDifficulty, setSelectedDifficulty] = useState('Medium');

  const [rawInput, setRawInput] = useState('');
  const [parsedItems, setParsedItems] = useState([]);
  const [editingCards, setEditingCards] = useState({});
  const [previewFilter, setPreviewFilter] = useState('all'); // 'all' | 'green' | 'yellow' | 'red' | 'approved' | 'grammar' | 'dupes'
  const [pageIndex, setPageIndex] = useState(0);

  const [isParsing, setIsParsing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [aiVerifying, setAiVerifying] = useState(false);
  const [autoFixGrammarOnBulk, setAutoFixGrammarOnBulk] = useState(true);
  const [useAiVerifyOnAutoPost, setUseAiVerifyOnAutoPost] = useState(false);
  const [publishProgress, setPublishProgress] = useState(null);
  const [resultSummary, setResultSummary] = useState(null);
  const [autoCheckBanner, setAutoCheckBanner] = useState('');
  const [statusError, setStatusError] = useState('');

  const availableTopics = useMemo(() => {
    const subj = portalSubjects.find((s) => s.name === selectedSubject);
    if (!subj?.topics?.length) return ['General'];
    return subj.topics.map((t) => (typeof t === 'string' ? t : t.name));
  }, [portalSubjects, selectedSubject]);

  const effectiveTopic = useMemo(() => {
    if (selectedTopic && selectedTopic !== 'All Topics' && availableTopics.includes(selectedTopic)) {
      return selectedTopic;
    }
    if (selectedMultiTopics.length > 0) return selectedMultiTopics[0];
    return availableTopics[0] || selectedSubject;
  }, [selectedTopic, availableTopics, selectedMultiTopics, selectedSubject]);

  const batchStats = useMemo(() => summarizeParsedBatch(parsedItems), [parsedItems]);
  const qualityStats = useMemo(() => summarizeBatchQuality(parsedItems), [parsedItems]);

  const filteredPreview = useMemo(() => {
    return parsedItems.filter((item) => {
      if (previewFilter === 'green' || previewFilter === 'valid' || previewFilter === 'clean') {
        return item.validationLevel === 'green';
      }
      if (previewFilter === 'yellow' || previewFilter === 'review') {
        return item.validationLevel === 'yellow';
      }
      if (previewFilter === 'red') {
        return item.validationLevel === 'red';
      }
      if (previewFilter === 'approved') {
        return Boolean(item.approved) && item.validationLevel !== 'red';
      }
      if (previewFilter === 'dupes') return Boolean(item.duplicateType);
      if (previewFilter === 'grammar') return item.grammarCheck?.status && item.grammarCheck.status !== 'pass';
      return true;
    });
  }, [parsedItems, previewFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPreview.length / CARDS_PER_PAGE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const visibleCards = filteredPreview.slice(
    safePage * CARDS_PER_PAGE,
    (safePage + 1) * CARDS_PER_PAGE
  );

  function handleSubjectChange(nextSubj) {
    setSelectedSubject(nextSubj);
    setSelectedTopic('All Topics');
    setSelectedMultiTopics([]);
  }

  function toggleMultiTopic(tName) {
    setSelectedMultiTopics((prev) =>
      prev.includes(tName) ? prev.filter((x) => x !== tName) : [...prev, tName]
    );
  }

  function handleParseQuestions() {
    setStatusError('');
    setResultSummary(null);
    setAutoCheckBanner('');
    if (!rawInput.trim()) {
      setStatusError('Please paste one or more MCQ questions into the editor first.');
      return;
    }
    setIsParsing(true);
    setTimeout(() => {
      try {
        const { items } = parseBulkQuestions(rawInput, allAdminQuestions);
        let working = items;
        if (autoFixGrammarOnBulk) {
          working = working.map((it) => revalidateParsedItem(applyGrammarFixToItem(it)));
        }
        working = detectBatchDuplicates(working, allAdminQuestions);
        const evaluated = evaluateBatchQuality(working).map((it) => ({
          ...it,
          approved: it.validationLevel === 'green',
          selected: it.validationLevel === 'green',
        }));
        setParsedItems(evaluated);
        setPreviewFilter('all');
        setPageIndex(0);
        setSubView('preview');
      } catch (err) {
        setStatusError(err.message || 'Could not parse pasted text.');
      } finally {
        setIsParsing(false);
      }
    }, 20);
  }

  async function handleAiAssistFormat() {
    if (!rawInput.trim()) {
      setStatusError('Please paste raw questions first before running AI Smart Format.');
      return;
    }
    setStatusError('');
    setAiVerifying(true);
    try {
      const res = await fetch('/api/ai/format-bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Auth': 'gktest-admin-urmilasamal100@gmail.com',
        },
        body: JSON.stringify({ rawText: rawInput }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !Array.isArray(data.items) || data.items.length === 0) {
        setAutoCheckBanner('Server AI formatting unavailable — formatted deterministically with local engine (raw text preserved).');
        handleParseQuestions();
        return;
      }
      const mapped = data.items.map((q, idx) =>
        revalidateParsedItem({
          tempId: `bulk-ai-${Date.now().toString(36)}-${idx}`,
          orderIndex: idx + 1,
          question: q.question || '',
          options: [0, 1, 2, 3].map((i) => q.options?.[i] || ''),
          correctIndex: q.correctIndex === 0 || q.correctIndex === 1 || q.correctIndex === 2 || q.correctIndex === 3 ? Number(q.correctIndex) : null,
          rawAnswer: q.correctIndex !== null && q.correctIndex !== undefined ? ['A', 'B', 'C', 'D'][Number(q.correctIndex)] || '' : '',
          explanation: q.explanation || '',
          rawBlockText: q.question || '',
          originalSnapshot: {
            question: q.question || '',
            options: [0, 1, 2, 3].map((i) => q.options?.[i] || ''),
            correctIndex: q.correctIndex ?? null,
            rawAnswer: '',
            explanation: q.explanation || '',
          },
          grammarApplied: true,
          approved: false,
          selected: false,
        })
      );
      const evaluated = evaluateBatchQuality(detectBatchDuplicates(mapped, allAdminQuestions)).map((it) => ({
        ...it,
        approved: it.validationLevel === 'green',
        selected: it.validationLevel === 'green',
      }));
      setParsedItems(evaluated);
      setSubView('preview');
      setAutoCheckBanner(`AI Smart Format organized ${evaluated.length} question(s) via ${data.provider}.`);
    } catch (_) {
      setAutoCheckBanner('AI assist failed — raw input preserved. Using deterministic formatter.');
      handleParseQuestions();
    } finally {
      setAiVerifying(false);
    }
  }

  function applyAiVerificationResults(itemsList, aiResults = [], provider = 'ai') {
    const map = new Map(aiResults.map((r) => [String(r.id || ''), r]));
    return itemsList.map((it) => {
      const r = map.get(String(it.tempId || ''));
      if (!r) return it;
      const suggestedIdx =
        r.suggestedCorrectIndex !== null &&
        r.suggestedCorrectIndex !== undefined &&
        Number(r.suggestedCorrectIndex) >= 0 &&
        Number(r.suggestedCorrectIndex) <= 3
          ? Number(r.suggestedCorrectIndex)
          : null;
      const mismatch =
        r.answerAccurate === false ||
        (suggestedIdx !== null && it.correctIndex !== null && suggestedIdx !== Number(it.correctIndex));
      return {
        ...it,
        aiCheck: {
          status: mismatch ? 'fail' : 'pass',
          provider,
          grammarOk: r.grammarOk !== false,
          grammarIssues: Array.isArray(r.grammarIssues) ? r.grammarIssues : [],
          correctedQuestion: r.correctedQuestion || '',
          correctedOptions: Array.isArray(r.correctedOptions) ? r.correctedOptions : [],
          suggestedCorrectIndex: suggestedIdx,
          factualNote: r.factualNote || '',
          suggestedExplanation: r.suggestedExplanation || '',
        },
      };
    });
  }

  async function handleRunBatchAiCheck() {
    if (parsedItems.length === 0) return;
    setAiVerifying(true);
    setStatusError('');
    setAutoCheckBanner('');
    try {
      const res = await verifyQuestionsWithAI({
        items: parsedItems.filter((it) => !it.missingOptions),
        preferredProvider: 'gemini',
      });
      if (!res.usedAi) {
        setAutoCheckBanner(res.reason || 'Deterministic Grammar, Answer Accuracy & Duplicate checks are active (no AI key configured).');
      } else {
        const updated = evaluateBatchQuality(applyAiVerificationResults(parsedItems, res.results, res.provider));
        setParsedItems(updated);
        const flagged = updated.filter((u) => u.aiCheck?.status === 'fail').length;
        setAutoCheckBanner(`AI Fact & Grammar Check (${res.provider}) inspected ${res.results.length} questions — ${flagged} answer mismatch(es) flagged.`);
      }
    } catch (err) {
      setStatusError(err.message || 'AI verification failed.');
    } finally {
      setAiVerifying(false);
    }
  }

  async function handleAutoCheckAndPost() {
    setStatusError('');
    setResultSummary(null);
    setAutoCheckBanner('');
    if (!rawInput.trim()) {
      setStatusError('Please paste one or more MCQ questions into the editor first.');
      return;
    }

    setIsParsing(true);
    try {
      const { items } = parseBulkQuestions(rawInput, allAdminQuestions);
      let working = items.map((it) =>
        autoFixGrammarOnBulk ? revalidateParsedItem(applyGrammarFixToItem(it)) : it
      );
      working = detectBatchDuplicates(working, allAdminQuestions);

      if (useAiVerifyOnAutoPost) {
        setAiVerifying(true);
        try {
          const validSlice = working.filter((it) => !it.missingOptions);
          if (validSlice.length > 0) {
            const aiRes = await verifyQuestionsWithAI({ items: validSlice, preferredProvider: 'gemini' });
            if (aiRes.usedAi && aiRes.results?.length) {
              working = applyAiVerificationResults(working, aiRes.results, aiRes.provider);
            }
          }
        } catch (_) {
          // Keep deterministic checks intact if AI fails or hits quota
        } finally {
          setAiVerifying(false);
        }
      }

      const evaluated = evaluateBatchQuality(working);
      const cleanReady = evaluated.filter((it) => it.cleanForAutoPost);
      const flaggedItems = evaluated.filter((it) => !it.cleanForAutoPost);

      if (cleanReady.length === 0) {
        setParsedItems(evaluated);
        setPreviewFilter('all');
        setPageIndex(0);
        setSubView('preview');
        setStatusError(
          `Auto-Check paused posting: 0 clean questions passed all checks (${flaggedItems.length} flagged for duplicate, answer mismatch, or missing fields). Review them below.`
        );
        return;
      }

      setIsParsing(false);
      setIsPublishing(true);
      setPublishProgress({ chunkIndex: 0, totalChunks: 1, processed: 0, total: cleanReady.length });
      const catMeta = buildBatchCategoryMeta();
      const qStats = summarizeBatchQuality(evaluated);
      const { batchRecord, savedQuestions, failedQuestions } = await publishQuestionsInBatches({
        questions: cleanReady.map((it) => ({ ...it, difficulty: it.difficulty || selectedDifficulty })),
        batchMeta: {
          ...catMeta,
          totalDetected: evaluated.length,
          needsReviewCount: flaggedItems.length,
        },
        mode: 'publish',
        onProgress: (p) => setPublishProgress(p),
      });

      setResultSummary({
        batchId: batchRecord.id,
        title: batchRecord.title,
        mode: 'publish',
        savedCount: savedQuestions.length,
        failedCount: failedQuestions.length,
        skippedInvalidCount: flaggedItems.length,
      });

      const grammarFixedCount = autoFixGrammarOnBulk ? qStats.grammarFixable : 0;
      setAutoCheckBanner(
        `Auto-Check Complete: Posted ${savedQuestions.length} verified unique question(s)` +
          (grammarFixedCount > 0 ? `, auto-fixed grammar on ${grammarFixedCount}` : '') +
          (flaggedItems.length > 0 ? `, and held ${flaggedItems.length} flagged/duplicate item(s) for your review.` : ' with 0 flagged issues!')
      );

      if (flaggedItems.length > 0) {
        setParsedItems(flaggedItems);
        setPreviewFilter('all');
        setPageIndex(0);
        setSubView('preview');
      } else {
        setParsedItems([]);
        setRawInput('');
      }
    } catch (err) {
      setStatusError(err.message || 'Auto Check & Post failed.');
    } finally {
      setIsParsing(false);
      setAiVerifying(false);
      setIsPublishing(false);
    }
  }

  function updateItemAndRedetect(tempId, updater) {
    setParsedItems((prev) => {
      const updated = prev.map((it) => {
        if (it.tempId !== tempId) return it;
        const patched = typeof updater === 'function' ? updater(it) : { ...it, ...updater };
        return revalidateParsedItem(patched);
      });
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
  }

  function handleAutoFixAllGrammar() {
    setParsedItems((prev) => {
      const updated = prev.map((it) => revalidateParsedItem(applyGrammarFixToItem(it)));
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
    setAutoCheckBanner('Applied Grammar, Capitalization & Punctuation fixes across all parsed questions.');
  }

  function handleRemoveItem(tempId) {
    setParsedItems((prev) => {
      const next = prev.filter((it) => it.tempId !== tempId);
      return evaluateBatchQuality(detectBatchDuplicates(next, allAdminQuestions));
    });
  }

  function handleSelectAllValid(checked) {
    setParsedItems((prev) =>
      prev.map((it) => (it.status === 'valid' ? { ...it, selected: checked } : it))
    );
  }

  function handleReformatInPreview() {
    setParsedItems((prev) => {
      const updated = prev.map((it) => revalidateParsedItem(it));
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
    setAutoCheckBanner('Formatted and re-organized all preview questions.');
  }

  function handleValidateAll() {
    setParsedItems((prev) => {
      const updated = prev.map((it) => revalidateParsedItem(it));
      return evaluateBatchQuality(detectBatchDuplicates(updated, allAdminQuestions));
    });
    setAutoCheckBanner('Validated all questions (GREEN = Structure Valid, YELLOW = Review, RED = Missing Required Fields).');
  }

  function handleApproveAllValid() {
    let approvedNow = 0;
    setParsedItems((prev) => {
      const evaluated = evaluateBatchQuality(detectBatchDuplicates(prev.map(revalidateParsedItem), allAdminQuestions));
      return evaluated.map((it) => {
        if (it.validationLevel === 'green') {
          approvedNow++;
          return { ...it, approved: true, selected: true };
        }
        return it;
      });
    });
    setAutoCheckBanner(`Approved ${approvedNow} valid (GREEN) question(s) — ready to publish!`);
  }

  function handleRestoreOriginal(tempId) {
    updateItemAndRedetect(tempId, (cur) => restoreOriginalItem(cur));
  }

  function handleApproveNeedsReview(tempId) {
    updateItemAndRedetect(tempId, (it) => {
      const revalidated = revalidateParsedItem(it);
      if (revalidated.status !== 'valid') {
        return it; // still missing required 4 options or answer
      }
      return { ...revalidated, approved: true, selected: true };
    });
  }

  function buildBatchCategoryMeta() {
    const chosenTopics =
      selectedMultiTopics.length > 0
        ? selectedMultiTopics
        : effectiveTopic
        ? [effectiveTopic]
        : [];

    if (categoryMode === 'state') {
      return {
        title: batchTitle.trim() || `State-wise Import: ${selectedState}`,
        categoryMode: 'state',
        mainCategory: 'State Special GK',
        subCategory: selectedState,
        subject: selectedState,
        topics: chosenTopics.length > 0 ? chosenTopics : [selectedState],
        stateTag: selectedState,
        exam: 'State GK / PSC',
        selectedCategories: {
          mode: 'State-wise',
          state: selectedState,
          subject: 'State Special GK',
          topics: chosenTopics,
        },
      };
    }

    if (categoryMode === 'exam') {
      return {
        title: batchTitle.trim() || `Exam-wise Import: ${selectedExam}`,
        categoryMode: 'exam',
        mainCategory: selectedSubject,
        subCategory: effectiveTopic,
        subject: effectiveTopic,
        topics: chosenTopics,
        stateTag: '',
        exam: selectedExam,
        selectedCategories: {
          mode: 'Exam-wise',
          exam: selectedExam,
          subject: selectedSubject,
          topics: chosenTopics,
        },
      };
    }

    if (categoryMode === 'multiple') {
      return {
        title: batchTitle.trim() || `Multi-Tag Import: ${selectedSubject} • ${selectedState}`,
        categoryMode: 'multiple',
        mainCategory: selectedSubject,
        subCategory: effectiveTopic,
        subject: effectiveTopic,
        topics: chosenTopics,
        stateTag: selectedState,
        exam: selectedExam,
        selectedCategories: {
          mode: 'Multiple Categories',
          subject: selectedSubject,
          topics: chosenTopics,
          state: selectedState,
          exam: selectedExam,
        },
      };
    }

    // Default: Subject-wise
    return {
      title: batchTitle.trim() || `Subject-wise Import: ${selectedSubject}`,
      categoryMode: 'subject',
      mainCategory: selectedSubject,
      subCategory: effectiveTopic,
      subject: effectiveTopic,
      topics: chosenTopics,
      stateTag: '',
      exam: 'Subject Practice',
      selectedCategories: {
        mode: 'Subject-wise',
        subject: selectedSubject,
        topics: chosenTopics,
      },
    };
  }

  async function runPublishAction({ targetItems, mode }) {
    setStatusError('');
    setResultSummary(null);
    if (!targetItems || targetItems.length === 0) {
      setStatusError('No eligible questions selected for this action.');
      return;
    }
    setIsPublishing(true);
    setPublishProgress({ chunkIndex: 0, totalChunks: 1, processed: 0, total: targetItems.length });

    const catMeta = buildBatchCategoryMeta();
    const stampedTargets = targetItems.map((it) => ({
      ...it,
      difficulty: it.difficulty || selectedDifficulty,
    }));
    try {
      const { batchRecord, savedQuestions, failedQuestions } = await publishQuestionsInBatches({
        questions: stampedTargets,
        batchMeta: {
          ...catMeta,
          totalDetected: batchStats.total,
          needsReviewCount: batchStats.needsReview,
        },
        mode,
        onProgress: (p) => setPublishProgress(p),
      });

      setResultSummary({
        batchId: batchRecord.id,
        title: batchRecord.title,
        mode,
        savedCount: savedQuestions.length,
        failedCount: failedQuestions.length,
        skippedInvalidCount: Math.max(0, parsedItems.length - targetItems.length),
      });

      // Remove successfully saved items from current workspace batch while keeping any failed/unselected items for review
      const savedTexts = new Set(savedQuestions.map((s) => s.question.trim().toLowerCase()));
      setParsedItems((prev) => prev.filter((p) => !savedTexts.has(p.question.trim().toLowerCase())));
    } catch (err) {
      setStatusError(err.message || 'Bulk publishing failed.');
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleRetryFailedBatch(batch) {
    if (!batch?.failedItems?.length) return;
    setIsPublishing(true);
    setStatusError('');
    try {
      const retryMode = batch.status === 'draft' ? 'draft' : 'publish';
      const { savedQuestions, failedQuestions } = await publishQuestionsInBatches({
        questions: batch.failedItems,
        batchMeta: {
          title: `${batch.title} (Retry)`,
          categoryMode: batch.categoryMode,
          selectedCategories: batch.selectedCategories,
          totalDetected: batch.failedItems.length,
          createdAt: batch.createdAt,
        },
        mode: retryMode,
        existingBatchId: batch.id,
        onProgress: (p) => setPublishProgress(p),
      });
      setResultSummary({
        batchId: batch.id,
        title: batch.title,
        mode: retryMode,
        savedCount: savedQuestions.length,
        failedCount: failedQuestions.length,
        skippedInvalidCount: 0,
      });
    } catch (err) {
      setStatusError(err.message || 'Retry failed.');
    } finally {
      setIsPublishing(false);
    }
  }

  function handleClearAll() {
    setRawInput('');
    setParsedItems([]);
    setResultSummary(null);
    setStatusError('');
    setSubView('editor');
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* HEADER + SUB-NAVIGATION */}
      <div className="quiz-card" style={{ borderTop: '4px solid #2563eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Dual Question Posting • Batch Pipeline
            </div>
            <h1 style={{ fontSize: '1.4rem', color: '#0f2744', margin: '2px 0 4px' }}>
              Bulk Question Import
            </h1>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
              Paste 10 to 500+ questions from ChatGPT, Gemini, PDFs, or Word in any common format — parse, review, detect duplicates, and publish safely.
            </p>
          </div>

          <div className="mode-tabs" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`mode-btn ${subView === 'editor' ? 'active' : ''}`}
              onClick={() => setSubView('editor')}
            >
              <ClipboardPaste size={15} /> Paste Editor
            </button>
            <button
              type="button"
              className={`mode-btn ${subView === 'preview' ? 'active' : ''}`}
              onClick={() => setSubView('preview')}
              disabled={parsedItems.length === 0}
            >
              <CopyCheck size={15} /> Preview ({parsedItems.length})
            </button>
            <button
              type="button"
              className={`mode-btn ${subView === 'history' ? 'active' : ''}`}
              onClick={() => setSubView('history')}
            >
              <History size={15} /> Import History ({importHistory.length})
            </button>
          </div>
        </div>
      </div>

      {statusError && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: 14, borderRadius: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <XCircle size={18} />
          <span>{statusError}</span>
        </div>
      )}

      {resultSummary && (
        <div style={{ background: resultSummary.failedCount > 0 ? '#fffbeb' : '#ecfdf5', border: `1px solid ${resultSummary.failedCount > 0 ? '#fde68a' : '#a7f3d0'}`, color: '#0f2744', padding: 16, borderRadius: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: resultSummary.failedCount > 0 ? '#92400e' : '#065f46' }}>
              {resultSummary.mode === 'draft' ? 'Saved Batch as Draft' : 'Bulk Publish Complete'}: {resultSummary.title}
            </div>
            <div style={{ fontSize: '0.86rem', color: '#334155', marginTop: 4 }}>
              Saved: <strong>{resultSummary.savedCount}</strong> &nbsp;|&nbsp;
              Failed: <strong>{resultSummary.failedCount}</strong>
              {resultSummary.skippedInvalidCount > 0 && ` | Remaining for Review: ${resultSummary.skippedInvalidCount}`}
            </div>
          </div>
          {onOpenManageAll && (
            <button type="button" className="btn btn-primary" onClick={onOpenManageAll}>
              <Database size={15} /> View in Manage All Questions
            </button>
          )}
        </div>
      )}

      {/* VIEW 1: TRACK PICKER & PASTE EDITOR */}
      {subView === 'editor' && (
        <div className="quiz-card">
          <div style={{ display: 'grid', gap: 14 }}>
            {/* CLEAN TRACK SWITCHER: SUBJECT-WISE / STATE-WISE / EXAM-WISE / MULTI-TAG */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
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

            {/* RELEVANT TRACK DROPDOWNS ONLY */}
            <div
              style={{
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: 14,
                display: 'grid',
                gap: 10,
              }}
            >
              <div className="admin-form-grid">
                {(categoryMode === 'subject' || categoryMode === 'exam' || categoryMode === 'multiple') && (
                  <>
                    <label className="admin-field">
                      <span>Subject</span>
                      <select
                        className="filter-select"
                        value={selectedSubject}
                        onChange={(e) => handleSubjectChange(e.target.value)}
                      >
                        {portalSubjects.map((s) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Sub-subject / Topic</span>
                      <select
                        className="filter-select"
                        value={selectedTopic}
                        onChange={(e) => setSelectedTopic(e.target.value)}
                      >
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
                    <span>State / Union Territory (28 States &amp; 8 UTs)</span>
                    <select
                      className="filter-select"
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                    >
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
                    <select
                      className="filter-select"
                      value={selectedExam}
                      onChange={(e) => setSelectedExam(e.target.value)}
                    >
                      {EXAM_CHOICES.map((ex) => (
                        <option key={ex} value={ex}>{ex}</option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="admin-field">
                  <span>Difficulty</span>
                  <select
                    className="filter-select"
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                  >
                    {DIFFICULTY_LEVELS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </label>
              </div>

              {/* OPTIONAL BATCH TITLE & MULTI-TOPIC TAGS (COLLAPSIBLE TO KEEP UI CLEAN) */}
              <details style={{ fontSize: '0.8rem', color: '#475569' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: '#0f2744' }}>
                  Optional: Batch Title &amp; Extra Topic Tags
                </summary>
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  <label className="admin-field">
                    <span>Batch Title (optional)</span>
                    <input
                      type="text"
                      className="filter-input"
                      placeholder="e.g., SSC CGL Polity Set 1 (100 MCQs)"
                      value={batchTitle}
                      onChange={(e) => setBatchTitle(e.target.value)}
                    />
                  </label>
                  {(categoryMode === 'subject' || categoryMode === 'multiple') && availableTopics.length > 0 && (
                    <div>
                      <div style={{ fontWeight: 700, marginBottom: 6 }}>Tag Additional Topics (optional):</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {availableTopics.map((t) => {
                          const active = selectedMultiTopics.includes(t);
                          return (
                            <button
                              key={t}
                              type="button"
                              className={`cat-chip ${active ? 'active' : ''}`}
                              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                              onClick={() => toggleMultiTopic(t)}
                            >
                              {active ? `✓ ${t}` : `+ ${t}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </details>
            </div>

            {/* LARGE QUESTION PASTE EDITOR */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <div>
                  <label htmlFor="bulk-paste-area" style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f2744', display: 'block' }}>
                    Paste Your Questions Here
                  </label>
                  <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#475569' }}>
                    Paste multiple-choice questions in any basic format. The system will automatically organize questions, options, answers and explanations.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                    onClick={() => setRawInput(BULK_SAMPLE_INPUT)}
                  >
                    <Sparkles size={13} /> Load Mixed-Format Sample
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                    onClick={handleClearAll}
                  >
                    <Trash2 size={13} /> Clear Input
                  </button>
                </div>
              </div>

              <textarea
                id="bulk-paste-area"
                className="filter-input"
                rows={14}
                style={{
                  width: '100%',
                  minHeight: 280,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                  fontSize: '0.86rem',
                  lineHeight: 1.55,
                  padding: 14,
                  resize: 'vertical',
                }}
                placeholder={`Paste 10, 50, 100, or 500+ questions here in any format...\n\nExample:\nQ1. What is the capital of India?\nA. New Delhi\nB. Mumbai\nC. Kolkata\nD. Chennai\nAnswer: A\nExplanation: New Delhi is the capital of India. (Optional)`}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
              />

              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.79rem', color: '#334155' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={autoFixGrammarOnBulk}
                      onChange={(e) => setAutoFixGrammarOnBulk(e.target.checked)}
                    />
                    Auto-Correct Grammar &amp; Spelling
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={useAiVerifyOnAutoPost}
                      onChange={(e) => setUseAiVerifyOnAutoPost(e.target.checked)}
                    />
                    Run AI Answer Verification (if AI key configured)
                  </label>
                </div>
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  Explanation is optional &bull; Keeps category selections
                </span>
              </div>

              {autoCheckBanner && (
                <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', fontSize: '0.84rem', fontWeight: 700 }}>
                  {autoCheckBanner}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Characters: <strong>{rawInput.length.toLocaleString()}</strong> &bull; Lines: <strong>{rawInput ? rawInput.split(/\r?\n/).length : 0}</strong>
                </span>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleParseQuestions}
                    disabled={isParsing || !rawInput.trim()}
                  >
                    {isParsing ? <><Loader2 size={16} className="spin-icon" /> Formatting...</> : <><Play size={16} /> Format All Questions</>}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleAiAssistFormat}
                    disabled={isParsing || aiVerifying || !rawInput.trim()}
                    title="Use server AI for unstructured raw pastes (falls back cleanly if not configured)"
                  >
                    {aiVerifying ? <><Loader2 size={15} className="spin-icon" /> AI Formatting...</> : <><Bot size={15} /> AI Assist Format</>}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ background: '#059669' }}
                    onClick={handleAutoCheckAndPost}
                    disabled={isParsing || isPublishing || aiVerifying || !rawInput.trim()}
                  >
                    {isPublishing ? (
                      <><Loader2 size={16} className="spin-icon" /> Checking &amp; Posting...</>
                    ) : (
                      <><ShieldCheck size={16} /> Auto Check &amp; Post Questions</>
                    )}
                  </button>
                  {parsedItems.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      onClick={() => setSubView('preview')}
                    >
                      <CopyCheck size={16} /> Preview ({parsedItems.length})
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: PARSED QUESTION PREVIEW, STATS, EDITING & BULK PUBLISHING */}
      {subView === 'preview' && (
        <div style={{ display: 'grid', gap: 18 }}>
          {/* SUMMARY KPI GRID: TOTAL / FORMATTED (GREEN) / CORRECTED / REVIEW (YELLOW) / INVALID (RED) / APPROVED */}
          <div className="admin-kpi-grid" style={{ marginBottom: 0 }}>
            <div className="admin-kpi-card">
              <div className="admin-kpi-lbl">Total Detected</div>
              <div className="admin-kpi-val">{batchStats.total}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #10b981' }}>
              <div className="admin-kpi-lbl">Valid (GREEN)</div>
              <div className="admin-kpi-val" style={{ color: '#059669' }}>{qualityStats.greenCount}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #2563eb' }}>
              <div className="admin-kpi-lbl">Corrected</div>
              <div className="admin-kpi-val" style={{ color: '#1d4ed8' }}>{qualityStats.correctedCount}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #f59e0b' }}>
              <div className="admin-kpi-lbl">Review (YELLOW)</div>
              <div className="admin-kpi-val" style={{ color: '#d97706' }}>{qualityStats.yellowCount}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #dc2626' }}>
              <div className="admin-kpi-lbl">Invalid (RED)</div>
              <div className="admin-kpi-val" style={{ color: '#b91c1c' }}>{qualityStats.redCount}</div>
            </div>
            <div className="admin-kpi-card" style={{ borderTop: '3px solid #059669' }}>
              <div className="admin-kpi-lbl">Approved</div>
              <div className="admin-kpi-val" style={{ color: '#059669' }}>{qualityStats.approvedCount}</div>
            </div>
          </div>

          {autoCheckBanner && (
            <div style={{ padding: '10px 14px', borderRadius: 10, background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46', fontSize: '0.84rem', fontWeight: 700 }}>
              {autoCheckBanner}
            </div>
          )}

          {/* GLOBAL FORMAT, GRAMMAR, VALIDATION & PUBLISHING TOOLBAR */}
          <div className="quiz-card" style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSubView('editor')}>
                  <ArrowLeft size={15} /> Back to Editor
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleReformatInPreview}>
                  <RefreshCw size={14} /> Format All Questions
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleAutoFixAllGrammar}>
                  <Sparkles size={14} /> Correct Grammar ({qualityStats.grammarFixable})
                </button>
                <button type="button" className="btn btn-secondary" onClick={handleValidateAll}>
                  <CheckCircle2 size={14} /> Validate All
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ color: '#059669', borderColor: '#6ee7b7' }}
                  onClick={handleApproveAllValid}
                >
                  <ShieldCheck size={14} /> Approve Valid Questions ({qualityStats.greenCount})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={aiVerifying || parsedItems.length === 0}
                  onClick={handleRunBatchAiCheck}
                >
                  {aiVerifying ? <><Loader2 size={14} className="spin-icon" /> AI Checking...</> : <><Bot size={14} /> AI Fact Check</>}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#059669' }}
                  disabled={isPublishing || qualityStats.approvedCount === 0}
                  onClick={() =>
                    runPublishAction({
                      targetItems: parsedItems.filter((it) => it.approved && it.validationLevel !== 'red' && it.status === 'valid'),
                      mode: 'publish',
                    })
                  }
                >
                  <Upload size={15} /> Publish Approved Questions ({qualityStats.approvedCount})
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  disabled={isPublishing || parsedItems.filter((it) => it.selected && it.status === 'valid').length === 0}
                  onClick={() =>
                    runPublishAction({
                      targetItems: parsedItems.filter((it) => it.selected && it.status === 'valid'),
                      mode: 'publish',
                    })
                  }
                >
                  <CheckCircle2 size={15} /> Publish Selected ({parsedItems.filter((it) => it.selected && it.status === 'valid').length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isPublishing || parsedItems.length === 0}
                  onClick={() =>
                    runPublishAction({
                      targetItems: parsedItems,
                      mode: 'draft',
                    })
                  }
                >
                  <Save size={15} /> Save Draft ({parsedItems.length})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isPublishing}
                  onClick={handleClearAll}
                  style={{ color: '#dc2626' }}
                >
                  <XCircle size={15} /> Clear
                </button>
              </div>
            </div>

            {isPublishing && publishProgress && (
              <div style={{ padding: 12, background: '#eff6ff', borderRadius: 10, border: '1px solid #bfdbfe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>
                  <span>Processing controlled batch {publishProgress.chunkIndex} of {publishProgress.totalChunks}...</span>
                  <span>{publishProgress.processed} / {publishProgress.total} MCQs</span>
                </div>
                <div className="q-progress-track" style={{ marginBottom: 0 }}>
                  <div
                    className="q-progress-fill"
                    style={{ width: `${Math.round((publishProgress.processed / Math.max(1, publishProgress.total)) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* PREVIEW FILTER CHIPS */}
            <div className="category-ribbon" style={{ marginBottom: 0 }}>
              {[
                { id: 'all', label: `All (${parsedItems.length})` },
                { id: 'green', label: `GREEN Valid (${qualityStats.greenCount})` },
                { id: 'approved', label: `Approved (${qualityStats.approvedCount})` },
                { id: 'yellow', label: `YELLOW Review (${qualityStats.yellowCount})` },
                { id: 'red', label: `RED Invalid (${qualityStats.redCount})` },
                { id: 'grammar', label: `Grammar Fixes (${qualityStats.grammarIssues})` },
                { id: 'dupes', label: `Duplicates (${batchStats.duplicates})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`cat-chip ${previewFilter === f.id ? 'active' : ''}`}
                  onClick={() => {
                    setPreviewFilter(f.id);
                    setPageIndex(0);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* EDITABLE QUESTION CARDS */}
          {visibleCards.length === 0 ? (
            <div className="quiz-card" style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
              No parsed questions in this filter view.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {visibleCards.map((item) => {
                const vLevel = item.validationLevel || (item.status === 'needs_review' ? 'red' : 'green');
                const borderCol = vLevel === 'red' ? '#dc2626' : vLevel === 'yellow' ? '#f59e0b' : '#10b981';
                const isCardEditing = Boolean(editingCards[item.tempId]) || vLevel !== 'green';
                return (
                  <div
                    key={item.tempId}
                    className="quiz-card"
                    style={{
                      padding: 18,
                      borderTop: `4px solid ${borderCol}`,
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 800, fontSize: '0.84rem', color: '#0f2744' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(item.selected)}
                            onChange={(e) =>
                              updateItemAndRedetect(item.tempId, { selected: e.target.checked })
                            }
                          />
                          <span>Q{item.orderIndex}.</span>
                        </label>

                        {/* STRUCTURAL VALIDATION STATUS (GREEN / YELLOW / RED) */}
                        {vLevel === 'green' ? (
                          <span className="q-pill" style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #6ee7b7' }}>
                            GREEN &bull; Valid Structure
                          </span>
                        ) : vLevel === 'yellow' ? (
                          <span className="q-pill" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' }}>
                            YELLOW &bull; Manual Review
                          </span>
                        ) : (
                          <span className="q-pill" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5' }}>
                            RED &bull; {item.issues.join(' • ') || 'Missing Required Fields'}
                          </span>
                        )}

                        {item.approved && vLevel !== 'red' && (
                          <span className="q-pill" style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #93c5fd' }}>
                            Approved
                          </span>
                        )}

                        {/* SEPARATE GRAMMAR STATUS */}
                        {item.grammarCheck && item.grammarCheck.status !== 'pass' ? (
                          <span className="q-pill" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }}>
                            Grammar: {item.grammarCheck.issues[0]}
                          </span>
                        ) : (
                          <span className="q-pill" style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                            {item.grammarApplied ? 'Grammar Corrected' : 'Grammar Clean'}
                          </span>
                        )}

                        {item.duplicateType && (
                          <span className="q-pill" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fca5a5' }}>
                            <AlertTriangle size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            {item.duplicateType === 'exact_db'
                              ? 'Duplicate in DB'
                              : item.duplicateType === 'exact_batch'
                              ? `Repeated (same as Q#${item.duplicateMatch?.orderIndex})`
                              : `${item.duplicateMatch?.similarity}% Similar in DB`}
                          </span>
                        )}
                      </div>

                      {/* PER-CARD BUTTONS: Edit, Apply Correction, Restore Original, Approve, Remove */}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                          onClick={() =>
                            setEditingCards((prev) => ({ ...prev, [item.tempId]: !isCardEditing }))
                          }
                        >
                          <Pencil size={12} /> {isCardEditing ? 'Done Edit' : 'Edit'}
                        </button>
                        {(item.grammarCheck?.hasAutoFix || item.accuracyCheck?.suggestedCorrectIndex !== null) && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.76rem', color: '#1d4ed8' }}
                            onClick={() =>
                              updateItemAndRedetect(item.tempId, (cur) => applyGrammarFixToItem(cur))
                            }
                          >
                            <Sparkles size={12} /> Apply Correction
                          </button>
                        )}
                        {item.originalSnapshot && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                            onClick={() => handleRestoreOriginal(item.tempId)}
                          >
                            <RotateCcw size={12} /> Restore Original
                          </button>
                        )}
                        {vLevel !== 'red' && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '5px 10px', fontSize: '0.76rem', background: item.approved ? '#1d4ed8' : '#059669' }}
                            onClick={() => handleApproveNeedsReview(item.tempId)}
                          >
                            <CheckCircle2 size={12} /> {item.approved ? 'Approved' : 'Approve'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: '0.76rem', color: '#dc2626' }}
                          onClick={() => handleRemoveItem(item.tempId)}
                        >
                          <Trash2 size={12} /> Remove
                        </button>
                      </div>
                    </div>

                    {isCardEditing ? (
                      <>
                        <label className="admin-field">
                          <span>Question</span>
                          <input
                            className="filter-input"
                            value={item.question}
                            onChange={(e) =>
                              updateItemAndRedetect(item.tempId, { question: e.target.value })
                            }
                          />
                        </label>

                        <div className="options-grid">
                          {['A', 'B', 'C', 'D'].map((letter, idx) => (
                            <label key={letter} className="admin-field">
                              <span>Option {letter}</span>
                              <input
                                className="filter-input"
                                value={item.options[idx] || ''}
                                placeholder={`Enter Option ${letter}...`}
                                onChange={(e) => {
                                  const nextOpts = [...item.options];
                                  nextOpts[idx] = e.target.value;
                                  updateItemAndRedetect(item.tempId, { options: nextOpts });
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
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                updateItemAndRedetect(item.tempId, {
                                  correctIndex: val,
                                  rawAnswer: val !== null ? ['A', 'B', 'C', 'D'][val] : '',
                                });
                              }}
                            >
                              <option value="">-- Missing / Select A-D --</option>
                              <option value={0}>Option A</option>
                              <option value={1}>Option B</option>
                              <option value={2}>Option C</option>
                              <option value={3}>Option D</option>
                            </select>
                          </label>

                          <label className="admin-field" style={{ gridColumn: 'span 2' }}>
                            <span>Explanation (optional)</span>
                            <input
                              className="filter-input"
                              value={item.explanation}
                              placeholder="Optional explanation"
                              onChange={(e) =>
                                updateItemAndRedetect(item.tempId, { explanation: e.target.value })
                              }
                            />
                          </label>
                        </div>
                      </>
                    ) : (
                      <div style={{ display: 'grid', gap: 6, fontSize: '0.9rem' }}>
                        <div style={{ fontWeight: 700, color: '#0f2744' }}>
                          Q{item.orderIndex}. {item.question}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 6 }}>
                          {['A', 'B', 'C', 'D'].map((letter, idx) => (
                            <div
                              key={letter}
                              style={{
                                padding: '6px 10px',
                                borderRadius: 8,
                                background: item.correctIndex === idx ? '#ecfdf5' : 'var(--surface-soft)',
                                border: `1px solid ${item.correctIndex === idx ? '#6ee7b7' : 'var(--border)'}`,
                                fontWeight: item.correctIndex === idx ? 700 : 500,
                              }}
                            >
                              <strong>{letter}.</strong> {item.options[idx]}
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                          <strong>Answer:</strong> {item.correctIndex !== null ? ['A', 'B', 'C', 'D'][item.correctIndex] : 'Missing'}
                          {item.explanation ? ` • Explanation: ${item.explanation}` : ''}
                        </div>
                      </div>
                    )}

                    {item.rawBlockText && (
                      <details style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Compare Original Input</summary>
                        <pre style={{ marginTop: 6, padding: 8, borderRadius: 8, background: 'var(--surface-soft)', whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, monospace' }}>
                          {item.rawBlockText}
                        </pre>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* PAGINATION FOR LARGE 500+ BATCHES */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={safePage <= 0}
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              >
                Prev Page
              </button>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#334155' }}>
                Page {safePage + 1} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              >
                Next Page
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: IMPORT HISTORY (PART 11) */}
      {subView === 'history' && (
        <div className="quiz-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <FileText size={20} color="#2563eb" />
            <h2 style={{ fontSize: '1.2rem', color: '#0f2744', margin: 0 }}>
              Bulk Import History ({importHistory.length})
            </h2>
          </div>

          {importHistory.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: '#64748b', fontSize: '0.92rem' }}>
              No bulk import batches recorded yet. Parse and publish or save a batch as draft to view history here.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {importHistory.map((b) => (
                <div
                  key={b.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 14,
                    background: 'var(--card)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <strong style={{ color: '#0f2744', fontSize: '0.98rem' }}>{b.title}</strong>
                      <span
                        className="q-pill"
                        style={{
                          background:
                            b.status === 'completed'
                              ? '#ecfdf5'
                              : b.status === 'draft'
                              ? '#eff6ff'
                              : '#fef2f2',
                          color:
                            b.status === 'completed'
                              ? '#065f46'
                              : b.status === 'draft'
                              ? '#1d4ed8'
                              : '#991b1b',
                        }}
                      >
                        {String(b.status || 'completed').toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 6 }}>
                      Date: {new Date(b.createdAt).toLocaleString()} &bull; Mode: <strong>{b.selectedCategories?.mode || b.categoryMode}</strong>
                      {b.selectedCategories?.subject ? ` • Subject: ${b.selectedCategories.subject}` : ''}
                      {b.selectedCategories?.state ? ` • State: ${b.selectedCategories.state}` : ''}
                      {b.selectedCategories?.exam ? ` • Exam: ${b.selectedCategories.exam}` : ''}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: '0.78rem', fontWeight: 700 }}>
                      <span className="pill">Total: {b.totalQuestions}</span>
                      <span className="pill" style={{ color: '#059669' }}>Published: {b.publishedCount}</span>
                      <span className="pill" style={{ color: '#1d4ed8' }}>Drafts: {b.draftCount}</span>
                      <span className="pill" style={{ color: '#dc2626' }}>Failed: {b.failedCount}</span>
                      <span className="pill" style={{ color: '#d97706' }}>Needs Review: {b.needsReviewCount}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    {b.failedCount > 0 && Array.isArray(b.failedItems) && b.failedItems.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-gold"
                        disabled={isPublishing}
                        onClick={() => handleRetryFailedBatch(b)}
                      >
                        <RefreshCw size={14} /> Retry Failed ({b.failedCount})
                      </button>
                    )}

                    {confirmDeleteBatchId === b.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ background: '#dc2626', padding: '7px 12px', fontSize: '0.8rem' }}
                          onClick={() => {
                            const removed = deleteImportBatchAndQuestions(b.id);
                            setConfirmDeleteBatchId(null);
                            setAutoCheckBanner(`Deleted batch "${b.title}" (${removed} posted question(s) removed).`);
                          }}
                        >
                          Confirm Delete Batch
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '7px 10px', fontSize: '0.8rem' }}
                          onClick={() => setConfirmDeleteBatchId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ color: '#dc2626', padding: '7px 12px', fontSize: '0.8rem' }}
                        onClick={() => setConfirmDeleteBatchId(b.id)}
                      >
                        <Trash2 size={14} /> Delete Batch Questions
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
