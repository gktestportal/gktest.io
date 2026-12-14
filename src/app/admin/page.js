'use client';

import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AGE_GROUPS,
  CATEGORY_TREE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_POINTS,
  EDUCATION_LEVELS,
  MAIN_CATEGORIES,
} from '@/data/questions';
import {
  AI_PROVIDERS,
  generateGKQuestions,
  testProviderConnection,
} from '@/lib/aiProviders';
import { useQuiz } from '@/context/QuizContext';

const AI_CONFIG_KEY = 'gk_india_academy_ai_keys_v1';

function buildDefaultAiConfig() {
  const obj = {};
  for (const p of AI_PROVIDERS) {
    obj[p.id] = { apiKey: '', model: p.defaultModel };
  }
  return obj;
}

export default function AdminPage() {
  const {
    allQuestions,
    customQuestions,
    addCustomQuestion,
    addCustomQuestionsBatch,
    deleteCustomQuestion,
  } = useQuiz();

  const [authed, setAuthed] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // AI Provider configs
  const [aiConfigs, setAiConfigs] = useState(buildDefaultAiConfig);
  const [activeProviderTab, setActiveProviderTab] = useState('groq');
  const [testResults, setTestResults] = useState({});
  const [testingProvider, setTestingProvider] = useState('');

  // AI Quiz Generator state
  const [genProvider, setGenProvider] = useState('groq');
  const [genMainCat, setGenMainCat] = useState(MAIN_CATEGORIES[0]);
  const [genSubCat, setGenSubCat] = useState(CATEGORY_TREE[MAIN_CATEGORIES[0]][0]);
  const [genCustomTopic, setGenCustomTopic] = useState('');
  const [genDifficulty, setGenDifficulty] = useState('Medium');
  const [genAgeGroup, setGenAgeGroup] = useState('Young Adults (18-25)');
  const [genEduLevel, setGenEduLevel] = useState('Graduate');
  const [genCount, setGenCount] = useState(5);
  const [genFocus, setGenFocus] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState([]);
  const [publishMsg, setPublishMsg] = useState('');

  // Manual Add MCQ state
  const [manMainCat, setManMainCat] = useState(MAIN_CATEGORIES[0]);
  const [manSubCat, setManSubCat] = useState(CATEGORY_TREE[MAIN_CATEGORIES[0]][0]);
  const [difficulty, setDifficulty] = useState('Medium');
  const [manAgeGroup, setManAgeGroup] = useState('All Ages');
  const [manEduLevel, setManEduLevel] = useState('Competitive Exams');
  const [exam, setExam] = useState('UPSC / SSC');
  const [question, setQuestion] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setAiConfigs((prev) => ({ ...prev, ...parsed }));
      }
    } catch (_) {}
  }, []);

  function saveAiConfig(next) {
    setAiConfigs(next);
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function updateProviderField(providerId, field, value) {
    const next = {
      ...aiConfigs,
      [providerId]: {
        ...aiConfigs[providerId],
        [field]: value,
      },
    };
    saveAiConfig(next);
  }

  async function handleTestProvider(providerId) {
    const cfg = aiConfigs[providerId];
    setTestingProvider(providerId);
    setTestResults((prev) => ({ ...prev, [providerId]: null }));
    try {
      const res = await testProviderConnection(providerId, cfg.apiKey, cfg.model);
      setTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: true, msg: `Connected (${res.latencyMs}ms): ${res.reply}` },
      }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: false, msg: err.message || 'Connection failed' },
      }));
    } finally {
      setTestingProvider('');
    }
  }

  function handleGenMainCatChange(val) {
    setGenMainCat(val);
    const subs = CATEGORY_TREE[val] || [];
    setGenSubCat(subs[0] || val);
  }

  function handleManMainCatChange(val) {
    setManMainCat(val);
    const subs = CATEGORY_TREE[val] || [];
    setManSubCat(subs[0] || val);
  }

  async function handleGenerateQuiz(e) {
    e.preventDefault();
    setGenError('');
    setPublishMsg('');
    const cfg = aiConfigs[genProvider];
    if (!cfg?.apiKey?.trim()) {
      setGenError(`Please enter and save your ${genProvider.toUpperCase()} API key in the AI Providers section above.`);
      return;
    }

    const effectiveSub = genCustomTopic.trim() || genSubCat;
    setGenerating(true);
    try {
      const items = await generateGKQuestions({
        providerId: genProvider,
        apiKey: cfg.apiKey,
        model: cfg.model,
        mainCategory: genMainCat,
        subCategory: effectiveSub,
        difficulty: genDifficulty,
        ageGroup: genAgeGroup,
        educationLevel: genEduLevel,
        count: genCount,
        customFocus: genFocus,
      });
      setDrafts(items);
      setSelectedDraftIds(items.map((q) => q.tempId));
    } catch (err) {
      setGenError(err.message || 'Failed to generate MCQs.');
    } finally {
      setGenerating(false);
    }
  }

  function toggleDraftSelection(tempId) {
    setSelectedDraftIds((prev) =>
      prev.includes(tempId) ? prev.filter((id) => id !== tempId) : [...prev, tempId]
    );
  }

  function handlePublishSelected() {
    const toPublish = drafts.filter((d) => selectedDraftIds.includes(d.tempId));
    if (toPublish.length === 0) return;
    addCustomQuestionsBatch(toPublish);
    setDrafts((prev) => prev.filter((d) => !selectedDraftIds.includes(d.tempId)));
    setSelectedDraftIds([]);
    setPublishMsg(`Published ${toPublish.length} AI-generated MCQ(s) to the live Quiz Arena!`);
    setTimeout(() => setPublishMsg(''), 4000);
  }

  function handleLogin(e) {
    e.preventDefault();
    if (email.trim().toLowerCase() === 'urmilasamal100@gmail.com' && password === 'palai123') {
      setAuthed(true);
      setError('');
    } else {
      setError('Invalid administrator email or password.');
    }
  }

  function handleAddQuestion(e) {
    e.preventDefault();
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return;
    addCustomQuestion({
      mainCategory: manMainCat,
      subCategory: manSubCat,
      subject: manSubCat,
      difficulty,
      ageGroup: manAgeGroup,
      educationLevel: manEduLevel,
      exam: exam.trim() || 'All Exams',
      question: question.trim(),
      options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
      correctIndex: Number(correctIndex),
      explanation: explanation.trim() || 'Verified GK India Academy answer.',
    });
    setQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setSavedMsg('Question added to the Quiz Arena!');
    setTimeout(() => setSavedMsg(''), 3000);
  }

  if (!authed) {
    return (
      <section style={{ padding: '60px 20px' }}>
        <div className="quiz-card" style={{ maxWidth: 440, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Lock size={22} color="#1d4ed8" />
            <h1 style={{ fontSize: '1.4rem', color: '#0f2744' }}>Admin Question Manager</h1>
          </div>
          {error && (
            <div style={{ background: '#fef2f2', color: '#991b1b', padding: 10, borderRadius: 8, marginBottom: 14, fontSize: '0.88rem' }}>
              {error}
            </div>
          )}
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="email"
              className="filter-input"
              placeholder="Admin Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              className="filter-input"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary">
              Sign In
            </button>
          </form>
        </div>
      </section>
    );
  }

  const activeProviderMeta = AI_PROVIDERS.find((p) => p.id === activeProviderTab) || AI_PROVIDERS[0];
  const activeCfg = aiConfigs[activeProviderTab] || { apiKey: '', model: activeProviderMeta.defaultModel };
  const activeTest = testResults[activeProviderTab];

  return (
    <section style={{ padding: '40px 0 72px' }}>
      <div className="container">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} color="#059669" />
            <h1 style={{ fontSize: '1.65rem', color: '#0f2744' }}>
              GK India Academy — Admin &amp; AI Studio ({allQuestions.length} MCQs)
            </h1>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => setAuthed(false)}>
            Lock Admin
          </button>
        </div>

        {/* 1. AI API Integration & Testing Facility */}
        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <KeyRound size={20} color="#1d4ed8" />
            <h2 style={{ fontSize: '1.2rem', color: '#0f2744' }}>
              1. AI API Integration &amp; Connection Tester
            </h2>
          </div>
          <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 16 }}>
            Configure your API keys for Groq, Google Gemini, OpenAI, or OpenRouter. Keys are saved locally in your browser and never committed to GitHub.
          </p>

          <div className="mode-tabs" style={{ marginBottom: 16 }}>
            {AI_PROVIDERS.map((p) => {
              const hasKey = Boolean(aiConfigs[p.id]?.apiKey?.trim());
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`mode-btn ${activeProviderTab === p.id ? 'active' : ''}`}
                  onClick={() => setActiveProviderTab(p.id)}
                >
                  <Cpu size={15} />
                  <span>{p.name}</span>
                  {hasKey && <CheckCircle2 size={14} color={activeProviderTab === p.id ? '#fbbf24' : '#059669'} />}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gap: 12, background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <input
                type="password"
                className="filter-input"
                placeholder={`${activeProviderMeta.name} API Key (${activeProviderMeta.keyPlaceholder})`}
                value={activeCfg.apiKey}
                onChange={(e) => updateProviderField(activeProviderMeta.id, 'apiKey', e.target.value)}
                aria-label={`${activeProviderMeta.name} API Key`}
              />
              <select
                className="filter-select"
                value={activeCfg.model}
                onChange={(e) => updateProviderField(activeProviderMeta.id, 'model', e.target.value)}
                aria-label={`${activeProviderMeta.name} Model`}
              >
                {activeProviderMeta.models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleTestProvider(activeProviderMeta.id)}
                disabled={testingProvider === activeProviderMeta.id}
              >
                {testingProvider === activeProviderMeta.id ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Testing...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Test API Connection
                  </>
                )}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.82rem', color: '#64748b' }}>
              <span>Get key from: <strong>{activeProviderMeta.docsHint}</strong></span>
              {activeTest && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 700,
                    color: activeTest.ok ? '#065f46' : '#991b1b',
                    background: activeTest.ok ? '#ecfdf5' : '#fef2f2',
                    padding: '4px 10px',
                    borderRadius: 9999,
                  }}
                >
                  {activeTest.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {activeTest.msg}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2. AI GK Question Generator & Publisher */}
        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Bot size={22} color="#d97706" />
            <h2 style={{ fontSize: '1.2rem', color: '#0f2744' }}>
              2. AI GK Question Generator &amp; Publisher
            </h2>
          </div>

          {genError && (
            <div style={{ background: '#fef2f2', color: '#991b1b', padding: 12, borderRadius: 8, marginBottom: 14, fontSize: '0.88rem' }}>
              {genError}
            </div>
          )}
          {publishMsg && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: 12, borderRadius: 8, marginBottom: 14, fontWeight: 700 }}>
              {publishMsg}
            </div>
          )}

          <form onSubmit={handleGenerateQuiz} style={{ display: 'grid', gap: 12 }}>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>AI Provider</span>
                <select className="filter-select" value={genProvider} onChange={(e) => setGenProvider(e.target.value)}>
                  {AI_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({aiConfigs[p.id]?.apiKey ? 'Key Set' : 'No Key'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Main Category</span>
                <select className="filter-select" value={genMainCat} onChange={(e) => handleGenMainCatChange(e.target.value)}>
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Sub-Category</span>
                <select className="filter-select" value={genSubCat} onChange={(e) => setGenSubCat(e.target.value)}>
                  {(CATEGORY_TREE[genMainCat] || []).map((sc) => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Difficulty (Simple → Very Difficult)</span>
                <select className="filter-select" value={genDifficulty} onChange={(e) => setGenDifficulty(e.target.value)}>
                  {DIFFICULTY_LEVELS.map((d) => (
                    <option key={d} value={d}>
                      {d} (+{DIFFICULTY_POINTS[d]} pts)
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Target Age Group</span>
                <select className="filter-select" value={genAgeGroup} onChange={(e) => setGenAgeGroup(e.target.value)}>
                  {AGE_GROUPS.map((ag) => (
                    <option key={ag} value={ag}>{ag}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Education Level</span>
                <select className="filter-select" value={genEduLevel} onChange={(e) => setGenEduLevel(e.target.value)}>
                  {EDUCATION_LEVELS.map((ed) => (
                    <option key={ed} value={ed}>{ed}</option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span>Questions Count</span>
                <select className="filter-select" value={genCount} onChange={(e) => setGenCount(Number(e.target.value))}>
                  <option value={3}>3 MCQs</option>
                  <option value={5}>5 MCQs</option>
                  <option value={8}>8 MCQs</option>
                  <option value={10}>10 MCQs</option>
                </select>
              </label>

              <label className="admin-field">
                <span>Custom Sub-Topic (Optional)</span>
                <input
                  className="filter-input"
                  placeholder="e.g. Quantum Mechanics, Fundamental Rights"
                  value={genCustomTopic}
                  onChange={(e) => setGenCustomTopic(e.target.value)}
                />
              </label>
            </div>

            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <input
                className="filter-input"
                placeholder="Optional AI instructions (e.g. Focus on 2025-26 updates, numericals, or UPSC prelims style)"
                value={genFocus}
                onChange={(e) => setGenFocus(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Generating...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Generate MCQs with AI
                  </>
                )}
              </button>
            </div>
          </form>

          {drafts.length > 0 && (
            <div style={{ marginTop: 22, borderTop: '1px solid #e2e8f0', paddingTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <h3 style={{ fontSize: '1.05rem', color: '#0f2744' }}>
                  Preview Generated MCQs ({selectedDraftIds.length}/{drafts.length} selected)
                </h3>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handlePublishSelected}
                  disabled={selectedDraftIds.length === 0}
                >
                  <Send size={15} /> Publish Selected to Site
                </button>
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                {drafts.map((d, idx) => {
                  const checked = selectedDraftIds.includes(d.tempId);
                  return (
                    <div
                      key={d.tempId}
                      style={{
                        border: checked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: 14,
                        background: checked ? '#f8fbff' : '#ffffff',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <label style={{ display: 'flex', gap: 10, cursor: 'pointer', flex: 1 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDraftSelection(d.tempId)}
                            style={{ marginTop: 4 }}
                          />
                          <div>
                            <div className="quiz-badges" style={{ marginBottom: 6 }}>
                              <span className="q-pill subj">{d.mainCategory} › {d.subCategory}</span>
                              <span className="q-pill diff">{d.difficulty}</span>
                              <span className="q-pill exam">{d.ageGroup}</span>
                              <span className="q-pill exam">{d.educationLevel}</span>
                            </div>
                            <strong style={{ color: '#0f2744', display: 'block', marginBottom: 6 }}>
                              {idx + 1}. {d.question}
                            </strong>
                            <div style={{ fontSize: '0.86rem', color: '#334155', display: 'grid', gap: 3 }}>
                              {d.options.map((opt, oi) => (
                                <span
                                  key={oi}
                                  style={{
                                    fontWeight: oi === d.correctIndex ? 700 : 400,
                                    color: oi === d.correctIndex ? '#065f46' : '#334155',
                                  }}
                                >
                                  {['A', 'B', 'C', 'D'][oi]}. {opt} {oi === d.correctIndex ? '✓' : ''}
                                </span>
                              ))}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 6 }}>
                              <strong>Explanation:</strong> {d.explanation}
                            </div>
                          </div>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 3. Manual Add New MCQ */}
        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: '1.15rem', color: '#0f2744', marginBottom: 14 }}>3. Add New MCQ Manually</h2>
          {savedMsg && (
            <div style={{ background: '#ecfdf5', color: '#065f46', padding: 10, borderRadius: 8, marginBottom: 14, fontWeight: 700 }}>
              {savedMsg}
            </div>
          )}
          <form onSubmit={handleAddQuestion} style={{ display: 'grid', gap: 12 }}>
            <div className="admin-form-grid">
              <select className="filter-select" value={manMainCat} onChange={(e) => handleManMainCatChange(e.target.value)}>
                {MAIN_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select className="filter-select" value={manSubCat} onChange={(e) => setManSubCat(e.target.value)}>
                {(CATEGORY_TREE[manMainCat] || []).map((sc) => (
                  <option key={sc} value={sc}>{sc}</option>
                ))}
              </select>
              <select className="filter-select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d} value={d}>{d} (+{DIFFICULTY_POINTS[d]} pts)</option>
                ))}
              </select>
              <select className="filter-select" value={manAgeGroup} onChange={(e) => setManAgeGroup(e.target.value)}>
                {AGE_GROUPS.map((ag) => (
                  <option key={ag} value={ag}>{ag}</option>
                ))}
              </select>
              <select className="filter-select" value={manEduLevel} onChange={(e) => setManEduLevel(e.target.value)}>
                {EDUCATION_LEVELS.map((ed) => (
                  <option key={ed} value={ed}>{ed}</option>
                ))}
              </select>
              <input className="filter-input" placeholder="Exam Tag (e.g. UPSC / SSC)" value={exam} onChange={(e) => setExam(e.target.value)} />
            </div>
            <input className="filter-input" placeholder="Question text *" value={question} onChange={(e) => setQuestion(e.target.value)} required />
            <div className="options-grid">
              <input className="filter-input" placeholder="Option A *" value={optA} onChange={(e) => setOptA(e.target.value)} required />
              <input className="filter-input" placeholder="Option B *" value={optB} onChange={(e) => setOptB(e.target.value)} required />
              <input className="filter-input" placeholder="Option C *" value={optC} onChange={(e) => setOptC(e.target.value)} required />
              <input className="filter-input" placeholder="Option D *" value={optD} onChange={(e) => setOptD(e.target.value)} required />
            </div>
            <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
              <select className="filter-select" value={correctIndex} onChange={(e) => setCorrectIndex(e.target.value)}>
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input className="filter-input" placeholder="Explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
              <button type="submit" className="btn btn-primary">
                <Plus size={16} /> Add MCQ
              </button>
            </div>
          </form>
        </div>

        {/* 4. Published Custom & AI Questions */}
        {customQuestions.length > 0 && (
          <div className="quiz-card">
            <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>
              Published AI &amp; Custom Questions ({customQuestions.length})
            </h2>
            {customQuestions.map((q) => (
              <div
                key={q.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <div>
                  <strong style={{ color: '#0f2744' }}>{q.question}</strong>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                    {q.mainCategory || q.subject} › {q.subCategory || q.subject} • {q.difficulty} • {q.ageGroup || 'All Ages'} • {q.educationLevel || 'All Levels'}
                    {q.generatedBy ? ` • AI: ${q.generatedBy.toUpperCase()}` : ''}
                  </div>
                </div>
                <button type="button" className="btn btn-secondary" onClick={() => deleteCustomQuestion(q.id)} aria-label="Delete question">
                  <Trash2 size={15} color="#ef4444" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
