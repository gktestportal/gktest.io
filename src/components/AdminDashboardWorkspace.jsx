'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  Crown,
  Database,
  Download,
  Eye,
  FilePlus2,
  Globe,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  AGE_GROUPS,
  CATEGORY_TREE,
  DIFFICULTY_LEVELS,
  DIFFICULTY_POINTS,
  EDUCATION_LEVELS,
  GEN_DEFAULTS,
  MAIN_CATEGORIES,
} from '@/data/questions';
import {
  AI_PROVIDERS,
  fetchAvailableModels,
  filterTextModels,
  generateGKQuestions,
  pickBestCostModel,
  testProviderConnection,
  verifyQuestionsWithAI,
} from '@/lib/aiProviders';
import { runFullQuestionCheck } from '@/lib/questionQualityCheck';
import { buildSitemapXml, collectSiteUrls, pingSearchEngines, SITE_URL } from '@/lib/seoSitemap';
import { fetchAndComputeAnalytics } from '@/lib/analyticsStore';
import { getResendConfig, saveResendConfig, sendResendEmail } from '@/lib/resendEmail';
import {
  contactConfirmationTemplate,
  passwordResetTemplate,
  signupWelcomeTemplate,
  subscribeWelcomeTemplate,
  winCelebrationTemplate,
} from '@/lib/emailTemplates';
import { useQuiz } from '@/context/QuizContext';
import AdminAnalyticsPanel from '@/components/AdminAnalyticsPanel';
import AdminPortalsManager from '@/components/AdminPortalsManager';
import AdminBulkImport from '@/components/AdminBulkImport';
import AdminManageQuestions from '@/components/AdminManageQuestions';
import PublicHomeView from '@/components/PublicHomeView';
import {
  INDIAN_EXAMS,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
  PREMIUM_SUBJECT_CATEGORIES,
} from '@/data/premiumResources';
import { accessTierToArray, tiersArrayToAccessTier } from '@/lib/portalStore';
import {
  ADMIN_TAB_EVENT,
  clearAdminSession,
  getCurrentUserRole,
  getLeftSidebarItems,
  isPrivilegedRole,
  ROLE_CHANGED_EVENT,
  saveAdminSession,
} from '@/config/navigation';

export const ADMIN_ACTIVE_TAB_KEY = 'gktest_admin_active_tab_v1';

const AI_CONFIG_KEY = 'gk_india_academy_ai_keys_v1';
const GEN_SETTINGS_KEY = 'gk_india_academy_gen_settings_v1';

const SIDEBAR_ICONS = {
  layout: LayoutDashboard,
  eye: Eye,
  chart: BarChart3,
  book: BookOpen,
  crown: Crown,
  bot: Bot,
  filePlus: FilePlus2,
  key: KeyRound,
  globe: Globe,
  mail: Mail,
  logout: LogOut,
  mapPin: MapPin,
  graduationCap: GraduationCap,
  upload: Upload,
  database: Database,
};

function buildDefaultAiConfig() {
  const obj = {};
  for (const p of AI_PROVIDERS) {
    obj[p.id] = { apiKey: '', model: p.defaultModel, availableModels: p.models };
  }
  return obj;
}

const defaultGenSettings = {
  genProvider: 'gemini',
  genMainCat: GEN_DEFAULTS.MAIN_CATEGORY,
  genSubCat: GEN_DEFAULTS.SUB_CATEGORY,
  genDifficulty: GEN_DEFAULTS.DIFFICULTY,
  genAgeGroup: GEN_DEFAULTS.AGE_GROUP,
  genEduLevel: GEN_DEFAULTS.EDUCATION_LEVEL,
  genCount: 5,
  genCustomTopic: '',
  genFocus: '',
};

export default function AdminDashboardWorkspace({ hideSidebar = false, onOpenPublicView }) {
  const {
    allQuestions,
    allAdminQuestions,
    freeQuestions,
    customQuestions,
    attemptHistory,
    portalSubjects,
    pendingReviewQuestions,
    addCustomQuestion,
    addCustomQuestionsBatch,
    approveQuestionDraft,
    rejectQuestionDraft,
    saveSubjectConfig,
    deleteSubjectConfig,
    updateCustomQuestion,
    deleteCustomQuestion,
  } = useQuiz();

  const [authed, setAuthed] = useState(false);
  const [userRole, setUserRole] = useState('public'); // 'public' | 'admin' | 'ceo'
  const [loginRole, setLoginRole] = useState('ceo');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Left-sidebar active section & mobile collapsible state
  const [activeTab, setActiveTab] = useState('overview');
  const [publicViewport, setPublicViewport] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [bankFilter, setBankFilter] = useState('all'); // 'all' | 'ai' | 'admin' | 'builtin'
  const [bankTierFilter, setBankTierFilter] = useState('all'); // 'all' | 'free' | 'premium'
  const [bankMainCat, setBankMainCat] = useState('All Subjects');
  const [bankSubCat, setBankSubCat] = useState('All Subcategories');
  const [bankSearch, setBankSearch] = useState('');
  const [editingId, setEditingId] = useState(null);

  // AI Provider configs
  const [aiConfigs, setAiConfigs] = useState(buildDefaultAiConfig);
  const [activeProviderTab, setActiveProviderTab] = useState('gemini');
  const [testResults, setTestResults] = useState({});
  const [testingProvider, setTestingProvider] = useState('');
  const [fetchingModels, setFetchingModels] = useState('');

  // AI Quiz Generator state
  const [genSettings, setGenSettings] = useState(defaultGenSettings);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [selectedDraftIds, setSelectedDraftIds] = useState([]);
  const [aiPublishTiers, setAiPublishTiers] = useState(['free', 'premium']);
  const [publishMsg, setPublishMsg] = useState('');

  // SEO & Ping state
  const [pingResults, setPingResults] = useState([]);
  const [pinging, setPinging] = useState(false);

  // Resend Email state
  const [resendCfg, setResendCfg] = useState({
    apiKey: '',
    fromEmail: 'GK India Academy <onboarding@resend.dev>',
    adminEmail: 'urmilasamal100@gmail.com',
  });
  const [testEmailTo, setTestEmailTo] = useState('urmilasamal100@gmail.com');
  const [testTemplateType, setTestTemplateType] = useState('win');
  const [emailTestStatus, setEmailTestStatus] = useState(null);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  // Manual Add MCQ state
  const [manMainCat, setManMainCat] = useState(MAIN_CATEGORIES[0]);
  const [manSubCat, setManSubCat] = useState(CATEGORY_TREE[MAIN_CATEGORIES[0]][0]);
  const [manStateTag, setManStateTag] = useState(INDIAN_STATES[0]);
  const [manExamTag, setManExamTag] = useState(INDIAN_EXAMS[1]?.label || 'UPSC Civil Services (IAS / IPS)');
  const [manAccessTiers, setManAccessTiers] = useState(['free', 'premium']);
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
  const [autoCheckBeforePost, setAutoCheckBeforePost] = useState(true);
  const [autoFixGrammarOnPost, setAutoFixGrammarOnPost] = useState(true);
  const [singleAiVerifyResult, setSingleAiVerifyResult] = useState(null);
  const [runningSingleAiCheck, setRunningSingleAiCheck] = useState(false);
  const [singleCheckBlockError, setSingleCheckBlockError] = useState('');
  const [serverStats, setServerStats] = useState(null);
  const [attemptReport, setAttemptReport] = useState(null);

  useEffect(() => {
    try {
      const role = getCurrentUserRole();
      if (isPrivilegedRole(role)) {
        setAuthed(true);
        setUserRole(role);
      } else {
        setAuthed(false);
        setUserRole('public');
      }
      const rawKeys = localStorage.getItem(AI_CONFIG_KEY);
      if (rawKeys) {
        const parsedKeys = JSON.parse(rawKeys);
        const sanitized = {};
        for (const p of AI_PROVIDERS) {
          const item = parsedKeys[p.id] || {};
          const cleanAvail = filterTextModels(item.availableModels || p.models);
          const avail = cleanAvail.length ? cleanAvail : p.models;
          const cleanSelected = filterTextModels([item.model])[0] || pickBestCostModel(p.id, avail, 'Simple');
          sanitized[p.id] = {
            apiKey: item.apiKey || '',
            availableModels: avail,
            model: cleanSelected,
          };
        }
        setAiConfigs((prev) => ({ ...prev, ...sanitized }));
      }
      const rawGen = localStorage.getItem(GEN_SETTINGS_KEY);
      if (rawGen) {
        const parsedGen = JSON.parse(rawGen);
        setGenSettings((prev) => ({ ...prev, ...parsedGen }));
        if (parsedGen.genProvider) setActiveProviderTab(parsedGen.genProvider);
      }
      const savedTab = localStorage.getItem(ADMIN_ACTIVE_TAB_KEY);
      if (savedTab) applyManualPresetForTab(savedTab);
      setResendCfg(getResendConfig());
    } catch (_) {}
    setSessionChecked(true);

    const onRoleSync = () => {
      const role = getCurrentUserRole();
      if (isPrivilegedRole(role)) {
        setAuthed(true);
        setUserRole(role);
      } else {
        setAuthed(false);
        setUserRole('public');
      }
    };
    const onTabSync = (ev) => {
      const next = ev?.detail?.tab || localStorage.getItem(ADMIN_ACTIVE_TAB_KEY);
      if (next) applyManualPresetForTab(next, false);
    };
    window.addEventListener(ROLE_CHANGED_EVENT, onRoleSync);
    window.addEventListener(ADMIN_TAB_EVENT, onTabSync);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, onRoleSync);
      window.removeEventListener(ADMIN_TAB_EVENT, onTabSync);
    };
  }, []);

  const sitemapUrlsCount = useMemo(() => collectSiteUrls(allQuestions).length, [allQuestions]);

  useEffect(() => {
    if (!authed || !isPrivilegedRole(userRole)) return;
    fetch('/api/admin/question-stats', {
      headers: { 'X-Admin-Auth': 'gktest-admin-urmilasamal100@gmail.com' },
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.d1Connected) setServerStats(data);
      })
      .catch(() => {});

    fetchAndComputeAnalytics({ rangeKey: 'all', isAdmin: true })
      .then((rep) => {
        if (rep) setAttemptReport(rep);
      })
      .catch(() => {});
  }, [authed, userRole, allQuestions.length]);

  const stats = useMemo(() => {
    const bank = allAdminQuestions || allQuestions;
    const aiCount = customQuestions.filter((q) => q.source === 'ai' || q.generatedBy).length;
    const manualCount = customQuestions.filter((q) => !q.generatedBy && q.source !== 'ai').length;
    const draftCount = bank.filter((q) => q.approvalStatus === 'draft').length;
    const freeTotalCount = allQuestions.filter((q) => q.accessTier === 'free' || q.accessTier === 'both').length;
    const premTotalCount = allQuestions.filter((q) => q.accessTier === 'premium' || q.accessTier === 'both').length;
    const configuredProviders = AI_PROVIDERS.filter((p) => Boolean(aiConfigs[p.id]?.apiKey?.trim())).length;
    const byCategory = (portalSubjects.length ? portalSubjects.map((s) => s.name) : MAIN_CATEGORIES).map((cat) => ({
      name: cat,
      count: bank.filter((q) => q.mainCategory === cat || q.subject === cat).length,
    }));

    const topicCounter = {};
    const diffCounter = { 'Simple / Easy': 0, 'Medium / Moderate': 0, 'Hard / Difficult': 0, 'Very Difficult / Advanced': 0 };
    for (const q of bank) {
      const cat = q.mainCategory || q.subject || 'General Knowledge';
      const topic = q.subCategory || q.subject || 'Static GK';
      const key = `${cat} › ${topic}`;
      topicCounter[key] = (topicCounter[key] || 0) + 1;

      const d = q.difficulty || 'Simple';
      if (d === 'Easy' || d === 'Simple') diffCounter['Simple / Easy']++;
      else if (d === 'Moderate' || d === 'Medium') diffCounter['Medium / Moderate']++;
      else if (d === 'Difficult' || d === 'Hard') diffCounter['Hard / Difficult']++;
      else diffCounter['Very Difficult / Advanced']++;
    }
    const byTopic = Object.entries(topicCounter)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const byDifficulty = Object.entries(diffCounter).map(([name, count]) => ({ name, count }));

    // Combine server attempt report + local session attempt history cleanly
    const srvAtt = serverStats?.studentAttempts;
    const localTotal = Array.isArray(attemptHistory) ? attemptHistory.length : 0;
    const localCorrect = (attemptHistory || []).filter((a) => a.isCorrect).length;
    const totalAttempts = srvAtt && srvAtt.totalAttempts > 0 ? srvAtt.totalAttempts : Math.max(attemptReport?.overview?.totalAttempts || 0, localTotal);
    const correctAttempts = srvAtt && srvAtt.totalAttempts > 0 ? srvAtt.correctAttempts : Math.max(attemptReport?.overview?.correctAttempts || 0, localCorrect);
    const wrongAttempts = Math.max(0, totalAttempts - correctAttempts);
    const attemptAccuracy = totalAttempts > 0 ? Number(((correctAttempts / totalAttempts) * 100).toFixed(2)) : 0;

    return {
      total: bank.length,
      publishedCount: allQuestions.length,
      draftCount,
      customTotal: customQuestions.length,
      freeTotalCount,
      premTotalCount,
      aiCount,
      manualCount,
      configuredProviders,
      byCategory,
      byTopic,
      byDifficulty,
      totalAttempts,
      correctAttempts,
      wrongAttempts,
      attemptAccuracy,
      mostPractisedSubjects: serverStats?.mostPractisedSubjects?.length ? serverStats.mostPractisedSubjects : (attemptReport?.mostAttemptedSubjects || []),
      mostPractisedTopics: serverStats?.mostPractisedTopics || [],
    };
  }, [allAdminQuestions, allQuestions, customQuestions, aiConfigs, portalSubjects, attemptHistory, serverStats, attemptReport]);

  function applyManualPresetForTab(tabId, broadcast = true) {
    const cleanTab =
      tabId === 'manual' || tabId === 'manual-free' || tabId === 'manual-premium'
        ? 'manual-subject'
        : tabId;
    setActiveTab(cleanTab);
    if (cleanTab === 'manual-state') {
      const stateCat = portalSubjects.find((s) => s.name === 'State Special GK');
      if (stateCat) {
        setManMainCat(stateCat.name);
        const firstSub = stateCat.topics?.[0];
        if (firstSub) setManSubCat(typeof firstSub === 'string' ? firstSub : firstSub.name);
      }
    }
    if (broadcast && typeof window !== 'undefined') {
      try {
        localStorage.setItem(ADMIN_ACTIVE_TAB_KEY, cleanTab);
        window.dispatchEvent(new CustomEvent(ADMIN_TAB_EVENT, { detail: { tab: cleanTab } }));
      } catch (_) {}
    }
  }

  const filteredBank = useMemo(() => {
    return allQuestions.filter((q) => {
      const isCustom = customQuestions.some((cq) => cq.id === q.id);
      if (bankFilter === 'ai' && q.source !== 'ai' && !q.generatedBy) return false;
      if (bankFilter === 'admin' && (!isCustom || q.source === 'ai' || q.generatedBy)) return false;
      if (bankFilter === 'builtin' && isCustom) return false;
      if (bankMainCat !== 'All Subjects' && q.mainCategory !== bankMainCat) return false;
      if (bankSubCat !== 'All Subcategories' && q.subCategory !== bankSubCat && q.subject !== bankSubCat) return false;
      if (bankSearch.trim()) {
        const s = bankSearch.trim().toLowerCase();
        const blob = `${q.question} ${q.mainCategory || ''} ${q.subCategory || ''} ${q.subject || ''} ${q.explanation || ''} ${q.exam || ''}`.toLowerCase();
        if (!blob.includes(s)) return false;
      }
      return true;
    });
  }, [allQuestions, customQuestions, bankFilter, bankMainCat, bankSubCat, bankSearch]);

  function updateGenSettings(patch) {
    setGenSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(GEN_SETTINGS_KEY, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  }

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

  async function handleFetchModels(providerId) {
    const cfg = aiConfigs[providerId];
    setFetchingModels(providerId);
    try {
      const models = await fetchAvailableModels(providerId, cfg.apiKey);
      const best = pickBestCostModel(providerId, models, 'Medium');
      const nextModel = models.includes(cfg.model) ? cfg.model : best;
      const next = {
        ...aiConfigs,
        [providerId]: {
          ...cfg,
          availableModels: models,
          model: nextModel,
        },
      };
      saveAiConfig(next);
      setTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: true, msg: `Loaded ${models.length} live models. Best cost-optimized: ${best}` },
      }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: false, msg: err.message || 'Failed to fetch models' },
      }));
    } finally {
      setFetchingModels('');
    }
  }

  async function handleTestProvider(providerId) {
    const cfg = aiConfigs[providerId];
    setTestingProvider(providerId);
    setTestResults((prev) => ({ ...prev, [providerId]: null }));
    try {
      const models = await fetchAvailableModels(providerId, cfg.apiKey).catch(() => cfg.availableModels || []);
      const modelToUse = models.includes(cfg.model)
        ? cfg.model
        : pickBestCostModel(providerId, models, 'Simple');
      const res = await testProviderConnection(providerId, cfg.apiKey, modelToUse, models);
      const finalModel = res.modelUsed || modelToUse;
      saveAiConfig({
        ...aiConfigs,
        [providerId]: { ...cfg, availableModels: models.length ? models : cfg.availableModels, model: finalModel },
      });
      setTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: true, msg: `Connected (${res.latencyMs}ms) using ${finalModel}: ${res.reply}` },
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
    updateGenSettings({
      genMainCat: val,
      genSubCat: GEN_DEFAULTS.SUB_CATEGORY,
    });
  }

  function handleManMainCatChange(val) {
    setManMainCat(val);
    const subjObj = portalSubjects.find((s) => s.name === val);
    const subs = (subjObj?.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
    setManSubCat(subs[0] || CATEGORY_TREE[val]?.[0] || val);
  }

  async function handleGenerateQuiz(e) {
    e.preventDefault();
    setGenError('');
    setPublishMsg('');
    const providerId = genSettings.genProvider;
    const cfg = aiConfigs[providerId];
    if (!cfg?.apiKey?.trim()) {
      setGenError(`Please configure your ${providerId.toUpperCase()} API key under "AI API Providers" in the left sidebar.`);
      return;
    }

    const effectiveSub = genSettings.genCustomTopic.trim() || genSettings.genSubCat;
    setGenerating(true);
    try {
      let models = cfg.availableModels || [];
      try {
        models = await fetchAvailableModels(providerId, cfg.apiKey);
      } catch (_) {}

      const chosenModel = pickBestCostModel(providerId, models, genSettings.genDifficulty);

      const items = await generateGKQuestions({
        providerId,
        apiKey: cfg.apiKey,
        model: chosenModel,
        availableModels: models,
        mainCategory: genSettings.genMainCat,
        subCategory: effectiveSub,
        difficulty: genSettings.genDifficulty,
        ageGroup: genSettings.genAgeGroup,
        educationLevel: genSettings.genEduLevel,
        count: genSettings.genCount,
        customFocus: genSettings.genFocus,
        existingQuestions: [...drafts, ...allQuestions],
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

  function togglePortalSelection(prevList, tier) {
    const exists = prevList.includes(tier);
    if (exists && prevList.length === 1) return prevList;
    return exists ? prevList.filter((t) => t !== tier) : [...prevList, tier];
  }

  async function handlePublishSelected() {
    const toPublish = drafts
      .filter((d) => selectedDraftIds.includes(d.tempId))
      .map((d) => ({ ...d, accessTier: 'both', approvalStatus: 'approved' }));
    if (toPublish.length === 0) return;
    addCustomQuestionsBatch(toPublish);
    setDrafts((prev) => prev.filter((d) => !selectedDraftIds.includes(d.tempId)));
    setSelectedDraftIds([]);
    setPublishMsg(`Published ${toPublish.length} MCQ(s) & updated Sitemap XML (${sitemapUrlsCount + toPublish.length} URLs)!`);
    handlePingSearchEngines();
    setTimeout(() => setPublishMsg(''), 5000);
  }

  function handleDownloadSitemap() {
    const xml = buildSitemapXml(allQuestions, SITE_URL);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportBankJson() {
    const payload = JSON.stringify(allQuestions, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gk-india-academy-mcqs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handlePingSearchEngines() {
    setPinging(true);
    try {
      const urls = collectSiteUrls(allQuestions, SITE_URL).map((u) => u.loc);
      const res = await pingSearchEngines(`${SITE_URL}/sitemap.xml`, urls.slice(0, 50));
      setPingResults(res);
    } finally {
      setPinging(false);
    }
  }

  function handleSaveResend(field, val) {
    const next = { ...resendCfg, [field]: val };
    setResendCfg(next);
    saveResendConfig(next);
  }

  async function handleSendTestTemplate() {
    setSendingTestEmail(true);
    setEmailTestStatus(null);
    try {
      let tpl;
      if (testTemplateType === 'win') {
        tpl = winCelebrationTemplate({ name: 'Aspirant', level: 4, levelTitle: 'Exam Warrior', points: 320, badge: '🛡️' });
      } else if (testTemplateType === 'reset') {
        tpl = passwordResetTemplate({ name: 'Aspirant', otpCode: '592841' });
      } else if (testTemplateType === 'contact') {
        tpl = contactConfirmationTemplate({ name: 'Aspirant', email: testEmailTo, subject: 'Quiz Feedback', message: 'Great GK platform!' });
      } else if (testTemplateType === 'subscribe') {
        tpl = subscribeWelcomeTemplate({ email: testEmailTo });
      } else {
        tpl = signupWelcomeTemplate({ name: 'Aspirant', email: testEmailTo, targetExam: 'UPSC / SSC' });
      }

      await sendResendEmail({
        to: testEmailTo.trim(),
        subject: tpl.subject,
        html: tpl.html,
      });
      setEmailTestStatus({ ok: true, msg: `Test "${testTemplateType}" email sent to ${testEmailTo}!` });
    } catch (err) {
      setEmailTestStatus({ ok: false, msg: err.message });
    } finally {
      setSendingTestEmail(false);
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === 'urmilasamal100@gmail.com' && password === 'palai123') {
      const chosenRole = isPrivilegedRole(loginRole) ? loginRole : 'ceo';
      setAuthed(true);
      setUserRole(chosenRole);
      setError('');
      saveAdminSession(cleanEmail, chosenRole);
    } else {
      setError('Invalid administrator email or password.');
    }
  }

  function handleLogout() {
    setAuthed(false);
    setUserRole('public');
    setPassword('');
    clearAdminSession();
  }

  function handleEditQuestion(q) {
    setEditingId(q.id);
    const subjNames = portalSubjects.map((s) => s.name);
    const mc = subjNames.includes(q.mainCategory) ? q.mainCategory : MAIN_CATEGORIES[0];
    setManMainCat(mc);
    const subjObj = portalSubjects.find((s) => s.name === mc);
    const validSubs = (subjObj?.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
    setManSubCat(validSubs.includes(q.subCategory) ? q.subCategory : (validSubs[0] || q.subCategory || mc));
    setManAccessTiers(accessTierToArray(q.accessTier));
    setDifficulty(DIFFICULTY_LEVELS.includes(q.difficulty) ? q.difficulty : 'Medium');
    setManAgeGroup(AGE_GROUPS.includes(q.ageGroup) ? q.ageGroup : 'All Ages');
    setManEduLevel(EDUCATION_LEVELS.includes(q.educationLevel) ? q.educationLevel : 'Competitive Exams');
    setExam(q.exam || 'All Exams');
    const allStatesAndUts = [...INDIAN_STATES, ...INDIAN_UNION_TERRITORIES];
    const matchedState = q.stateTag && allStatesAndUts.includes(q.stateTag) ? q.stateTag : '';
    const matchedExam = INDIAN_EXAMS.find((ex) => ex.id !== 'all' && ex.label === q.exam);
    if (matchedState) {
      setManStateTag(matchedState);
      setActiveTab('manual-state');
    } else if (matchedExam) {
      setManExamTag(matchedExam.label);
      setActiveTab('manual-exam');
    } else {
      setActiveTab('manual-subject');
    }
    setQuestion(q.question || '');
    setOptA(q.options?.[0] || '');
    setOptB(q.options?.[1] || '');
    setOptC(q.options?.[2] || '');
    setOptD(q.options?.[3] || '');
    setCorrectIndex(Number(q.correctIndex || 0));
    setExplanation(q.explanation || '');
    setSavedMsg('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const singleQualityReport = useMemo(() => {
    const comparePool = editingId
      ? (allQuestions || []).filter((item) => item.id !== editingId)
      : (allQuestions || []);
    return runFullQuestionCheck(
      {
        question,
        options: [optA, optB, optC, optD],
        correctIndex,
        explanation,
        aiCheck: singleAiVerifyResult,
      },
      comparePool
    );
  }, [question, optA, optB, optC, optD, correctIndex, explanation, singleAiVerifyResult, editingId, allQuestions]);

  function handleCancelEdit() {
    setEditingId(null);
    setQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setSingleAiVerifyResult(null);
    setSingleCheckBlockError('');
  }

  function handleApplySingleGrammarFix() {
    const fixed = singleQualityReport?.grammar?.fixed;
    if (!fixed) return;
    if (fixed.question) setQuestion(fixed.question);
    if (fixed.options?.[0] !== undefined) setOptA(fixed.options[0]);
    if (fixed.options?.[1] !== undefined) setOptB(fixed.options[1]);
    if (fixed.options?.[2] !== undefined) setOptC(fixed.options[2]);
    if (fixed.options?.[3] !== undefined) setOptD(fixed.options[3]);
    if (explanation.trim() && fixed.explanation) setExplanation(fixed.explanation);
    setSingleCheckBlockError('');
  }

  async function handleRunSingleAiCheck() {
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) {
      setSingleCheckBlockError('Enter question text and all 4 options before running AI Fact & Grammar Check.');
      return;
    }
    setRunningSingleAiCheck(true);
    setSingleCheckBlockError('');
    try {
      const res = await verifyQuestionsWithAI({
        items: [
          {
            id: 'single-draft',
            question,
            options: [optA, optB, optC, optD],
            correctIndex: Number(correctIndex),
            explanation,
          },
        ],
        preferredProvider: genSettings?.genProvider || 'gemini',
        localAiConfigs: aiConfigs,
      });
      if (!res.usedAi || !res.results?.length) {
        setSingleCheckBlockError(res.reason || 'Deterministic Grammar, Answer & Duplicate checks passed; no AI key configured for deep fact-check.');
        setSingleAiVerifyResult(null);
      } else {
        const r = res.results[0];
        setSingleAiVerifyResult({
          status: r.answerAccurate === false ? 'fail' : 'pass',
          grammarOk: r.grammarOk !== false,
          grammarIssues: Array.isArray(r.grammarIssues) ? r.grammarIssues : [],
          correctedQuestion: r.correctedQuestion || '',
          correctedOptions: Array.isArray(r.correctedOptions) ? r.correctedOptions : [],
          suggestedCorrectIndex:
            r.suggestedCorrectIndex !== null && r.suggestedCorrectIndex !== undefined
              ? Number(r.suggestedCorrectIndex)
              : null,
          factualNote: r.factualNote || '',
          suggestedExplanation: r.suggestedExplanation || '',
          provider: res.provider,
        });
      }
    } catch (err) {
      setSingleCheckBlockError(err.message || 'AI verification request failed.');
    } finally {
      setRunningSingleAiCheck(false);
    }
  }

  function handleAddQuestion(e, { bypassChecks = false } = {}) {
    if (e && e.preventDefault) e.preventDefault();
    if (!question.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) return;
    setSingleCheckBlockError('');

    const comparePool = editingId
      ? (allQuestions || []).filter((item) => item.id !== editingId)
      : (allQuestions || []);
    const report = runFullQuestionCheck(
      {
        question,
        options: [optA, optB, optC, optD],
        correctIndex,
        explanation,
        aiCheck: singleAiVerifyResult,
      },
      comparePool
    );

    if (autoCheckBeforePost && !bypassChecks) {
      if (report.duplicate.status === 'duplicate') {
        setSingleCheckBlockError(`Auto-Check paused posting: ${report.duplicate.message}`);
        return;
      }
      if (report.accuracy.status === 'fail') {
        setSingleCheckBlockError(`Auto-Check paused posting: ${report.accuracy.issues.join(' • ')}`);
        return;
      }
      if (singleAiVerifyResult?.status === 'fail') {
        setSingleCheckBlockError(
          `AI Answer Accuracy Check flagged Option ${['A', 'B', 'C', 'D'][singleAiVerifyResult.suggestedCorrectIndex ?? correctIndex]}: ${singleAiVerifyResult.factualNote}`
        );
        return;
      }
    }

    const useFixed = autoCheckBeforePost && autoFixGrammarOnPost && report.grammar.hasAutoFix;
    const finalQuestion = useFixed && report.grammar.fixed.question ? report.grammar.fixed.question : question.trim();
    const finalOptions = useFixed
      ? [0, 1, 2, 3].map((i) => report.grammar.fixed.options[i] || [optA, optB, optC, optD][i].trim())
      : [optA.trim(), optB.trim(), optC.trim(), optD.trim()];
    const finalExplanation =
      useFixed && explanation.trim() && report.grammar.fixed.explanation
        ? report.grammar.fixed.explanation
        : explanation.trim() || 'Verified GK India Academy answer.';

    const manualMode =
      activeTab === 'manual-state' ? 'state' : activeTab === 'manual-exam' ? 'exam' : 'subject';
    const targetMainCategory = manualMode === 'state' ? 'State Special GK' : manMainCat;
    const targetSubCategory = manualMode === 'state' ? manStateTag : manSubCat;
    const targetExam =
      manualMode === 'exam'
        ? manExamTag
        : manualMode === 'state'
        ? 'State GK / PSC'
        : 'Subject Practice';
    const targetStateTag = manualMode === 'state' ? manStateTag : '';

    const payload = {
      source: 'admin',
      submittedBy: 'Admin',
      mainCategory: targetMainCategory,
      subCategory: targetSubCategory,
      subject: targetSubCategory,
      stateTag: targetStateTag,
      accessTier: 'both',
      approvalStatus: 'approved',
      difficulty: 'Simple',
      ageGroup: 'All Ages',
      educationLevel: 'All Levels',
      exam: targetExam,
      question: finalQuestion,
      options: finalOptions,
      correctIndex: Number(correctIndex),
      explanation: finalExplanation,
    };
    const locationLabel =
      manualMode === 'state'
        ? `State-wise › ${manStateTag}`
        : manualMode === 'exam'
        ? `Exam-wise › ${manExamTag} (${targetMainCategory})`
        : `Subject-wise › ${targetMainCategory} › ${targetSubCategory}`;
    if (editingId) {
      updateCustomQuestion(editingId, payload);
      setEditingId(null);
      setSavedMsg(`Auto-Checked & Updated MCQ under "${locationLabel}" — synced to Practice & Mock Tests!`);
    } else {
      addCustomQuestion(payload);
      setSavedMsg(`Auto-Checked & Posted MCQ under "${locationLabel}" — now live in both Practice & Mock Tests!`);
    }
    setQuestion('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setExplanation('');
    setSingleAiVerifyResult(null);
    setSingleCheckBlockError('');
    setTimeout(() => setSavedMsg(''), 3500);
  }

  if (!sessionChecked) {
    return (
      <section style={{ padding: '60px 20px' }}>
        <div className="quiz-card" style={{ maxWidth: 440, margin: '0 auto', textAlign: 'center', color: '#475569' }}>
          Checking admin session...
        </div>
      </section>
    );
  }

  const hasAdminAccess = authed && isPrivilegedRole(userRole);

  if (!hasAdminAccess) {
    return (
      <section style={{ padding: '60px 20px' }}>
        <div className="quiz-card" style={{ maxWidth: 440, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Lock size={22} color="#1d4ed8" />
            <h1 style={{ fontSize: '1.4rem', color: '#0f2744' }}>Admin / CEO Portal Login</h1>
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
            <select
              className="filter-select"
              value={loginRole}
              onChange={(e) => setLoginRole(e.target.value)}
              aria-label="Session Role"
            >
              <option value="ceo">Role: CEO</option>
              <option value="admin">Role: Admin</option>
            </select>
            <button type="submit" className="btn btn-primary">
              Sign In
            </button>
          </form>
        </div>
      </section>
    );
  }

  const activeProviderMeta = AI_PROVIDERS.find((p) => p.id === activeProviderTab) || AI_PROVIDERS[0];
  const activeCfg = aiConfigs[activeProviderTab] || {
    apiKey: '',
    model: activeProviderMeta.defaultModel,
    availableModels: activeProviderMeta.models,
  };
  const modelChoices = activeCfg.availableModels?.length ? activeCfg.availableModels : activeProviderMeta.models;
  const activeTest = testResults[activeProviderTab];

  const subCatOptions =
    genSettings.genMainCat !== GEN_DEFAULTS.MAIN_CATEGORY && CATEGORY_TREE[genSettings.genMainCat]
      ? CATEGORY_TREE[genSettings.genMainCat]
      : [];

  const badgeByTab = {
    'manual-subject': stats.total,
    providers: `${stats.configuredProviders}/4`,
  };
  const allLeftItems = getLeftSidebarItems(userRole).map((item) => ({
    ...item,
    icon: SIDEBAR_ICONS[item.iconKey] || LayoutDashboard,
    badge: badgeByTab[item.id],
  }));
  const sidebarTabs = allLeftItems.filter((item) => item.kind === 'tab');
  const sidebarActions = allLeftItems.filter((item) => item.kind === 'action');
  const activeTabLabel = sidebarTabs.find((t) => t.id === activeTab)?.label || 'Dashboard Home';

  return (
    <section style={{ padding: hideSidebar ? '4px 0 36px' : '28px 0 64px' }}>
      <div className={hideSidebar ? '' : 'container'}>
        {onOpenPublicView && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16, padding: '10px 14px', borderRadius: 12, background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="#d97706" />
              <strong style={{ fontSize: '0.92rem' }}>Admin Command Workspace • {activeTabLabel}</strong>
            </div>
            <button type="button" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={onOpenPublicView}>
              Site View
            </button>
          </div>
        )}
        <div className={hideSidebar ? '' : 'admin-shell'}>
          {/* Mobile Collapsible Dashboard Menu Bar (<= 900px) */}
          {!hideSidebar && allLeftItems.length > 0 && (
            <div className="admin-mobile-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="#fbbf24" />
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ffffff' }}>
                    {activeTabLabel}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#93c5fd' }}>
                    Role: {userRole.toUpperCase()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                onClick={() => setMobileSidebarOpen((v) => !v)}
                aria-expanded={mobileSidebarOpen}
                aria-label="Toggle Admin Sidebar"
              >
                {mobileSidebarOpen ? <X size={16} /> : <Menu size={16} />}
                <span>{mobileSidebarOpen ? 'Close Menu' : 'Dashboard Menu'}</span>
              </button>
            </div>
          )}

          {/* LEFT-SIDEBAR ADMIN / CEO NAVIGATION (Rendered ONLY for 'admin' or 'ceo' role) */}
          {!hideSidebar && allLeftItems.length > 0 && (
            <aside
              className={`admin-sidebar ${mobileSidebarOpen ? '' : 'mobile-collapsed'}`}
              aria-label="Admin Dashboard Sidebar"
            >
              <div className="admin-sidebar-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <ShieldCheck size={22} color="#fbbf24" />
                  <div>
                    <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>Admin Dashboard</span>
                      <span style={{ fontSize: '0.65rem', background: '#f59e0b', color: '#091a32', padding: '1px 6px', borderRadius: 9999, fontWeight: 800 }}>
                        {userRole.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#93c5fd' }}>urmilasamal100@gmail.com</div>
                  </div>
                </div>
              </div>

              <nav className="admin-nav-list">
                {sidebarTabs.map((item, idx) => {
                  const Icon = item.icon;
                  const prevSubGroup = idx > 0 ? sidebarTabs[idx - 1].subGroup : undefined;
                  const showSubGroupHeader = item.subGroup && item.subGroup !== prevSubGroup;
                  return (
                    <React.Fragment key={item.id}>
                      {showSubGroupHeader && (
                        <div
                          style={{
                            marginTop: 8,
                            marginBottom: 2,
                            padding: '6px 10px 2px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            letterSpacing: '0.08em',
                            color: '#fbbf24',
                            borderTop: '1px solid rgba(255,255,255,0.1)',
                          }}
                        >
                          {item.subGroup}
                        </div>
                      )}
                      <button
                        type="button"
                        className={`admin-nav-btn ${activeTab === item.id ? 'active' : ''}`}
                        onClick={() => {
                          applyManualPresetForTab(item.id);
                          setMobileSidebarOpen(false);
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                          <Icon size={16} />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: 9999,
                              background: activeTab === item.id ? '#091a32' : 'rgba(255,255,255,0.14)',
                              color: activeTab === item.id ? '#fbbf24' : '#e2e8f0',
                            }}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </React.Fragment>
                  );
                })}
              </nav>

              {sidebarActions.length > 0 && (
                <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
                  {sidebarActions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        className="admin-nav-btn"
                        onClick={() => {
                          if (act.action === 'logout') handleLogout();
                        }}
                        style={{ color: '#fca5a5' }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                          <Icon size={16} />
                          <span>{act.label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>
          )}

          {/* MAIN WORKSPACE PANEL */}
          <div className="admin-main">
            {/* TAB 1: BASIC ADMIN DASHBOARD OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
                  <div>
                    <h1 style={{ fontSize: '1.6rem', color: '#0f2744' }}>Admin Control Center</h1>
                    <p style={{ fontSize: '0.88rem', color: '#64748b' }}>
                      Overview of MCQs, AI generation, custom questions, SEO indexing, and email services.
                    </p>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={handleExportBankJson}>
                    <Download size={15} /> Export JSON
                  </button>
                </div>

                <div className="admin-kpi-grid">
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl"><Database size={13} style={{ verticalAlign: 'middle' }} /> Total MCQs</div>
                    <div className="admin-kpi-val">{stats.total}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl"><Bot size={13} style={{ verticalAlign: 'middle' }} /> AI Generated</div>
                    <div className="admin-kpi-val">{stats.aiCount}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl"><FilePlus2 size={13} style={{ verticalAlign: 'middle' }} /> Manual MCQs</div>
                    <div className="admin-kpi-val">{stats.manualCount}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl"><Globe size={13} style={{ verticalAlign: 'middle' }} /> Sitemap URLs</div>
                    <div className="admin-kpi-val">{sitemapUrlsCount}</div>
                  </div>
                  <div className="admin-kpi-card">
                    <div className="admin-kpi-lbl"><KeyRound size={13} style={{ verticalAlign: 'middle' }} /> AI Keys Active</div>
                    <div className="admin-kpi-val">{stats.configuredProviders}/4</div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="quiz-card" style={{ marginBottom: 22 }}>
                  <h2 style={{ fontSize: '1.1rem', color: '#0f2744', marginBottom: 12 }}>Quick Dashboard Actions</h2>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-primary" onClick={() => setActiveTab('analytics')}>
                      <BarChart3 size={15} /> Analytics
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('ai-gen')}>
                      <Sparkles size={15} /> AI Studio
                    </button>
                    <button type="button" className="btn btn-primary" style={{ background: '#059669' }} onClick={() => applyManualPresetForTab('manual-subject')}>
                      <BookOpen size={15} /> Subject-wise MCQ ({stats.total})
                    </button>
                    <button type="button" className="btn btn-primary" style={{ background: '#0284c7' }} onClick={() => applyManualPresetForTab('manual-state')}>
                      <MapPin size={15} /> State-wise MCQ
                    </button>
                    <button type="button" className="btn btn-primary" style={{ background: '#7c3aed' }} onClick={() => applyManualPresetForTab('manual-exam')}>
                      <GraduationCap size={15} /> Exam-wise MCQ
                    </button>
                    <button type="button" className="btn btn-gold" onClick={() => applyManualPresetForTab('bulk-import')}>
                      <Upload size={15} /> Bulk Question Import
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => applyManualPresetForTab('manage-questions')}>
                      <Database size={15} /> Manage All Questions ({stats.total})
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('portals')}>
                      <BookOpen size={15} /> Subjects
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('seo')}>
                      <Send size={15} /> SEO Ping
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setActiveTab('email')}>
                      <Mail size={15} /> Test Email
                    </button>
                  </div>
                </div>

                {/* Category, Difficulty, Topic & Private Student Attempt Breakdown (Admin-Only) */}
                <div className="quiz-card" style={{ marginBottom: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <BarChart3 size={20} color="#1d4ed8" />
                      <h2 style={{ fontSize: '1.1rem', color: '#0f2744', margin: 0 }}>Private Question Bank &amp; Student Attempt Statistics</h2>
                    </div>
                    <span className="q-pill subj">Admin-Only • Hidden From Public</span>
                  </div>

                  {/* Private Attempt KPI Strip */}
                  <div className="admin-kpi-grid" style={{ marginBottom: 18 }}>
                    <div className="admin-kpi-card">
                      <div className="admin-kpi-lbl">Published / Drafts</div>
                      <div className="admin-kpi-val">{stats.publishedCount} <span style={{ fontSize: '0.95rem', color: '#64748b' }}>/ {stats.draftCount}d</span></div>
                    </div>
                    <div className="admin-kpi-card">
                      <div className="admin-kpi-lbl">Total Student Attempts</div>
                      <div className="admin-kpi-val">{stats.totalAttempts}</div>
                    </div>
                    <div className="admin-kpi-card">
                      <div className="admin-kpi-lbl">Correct Attempts</div>
                      <div className="admin-kpi-val" style={{ color: '#059669' }}>{stats.correctAttempts}</div>
                    </div>
                    <div className="admin-kpi-card">
                      <div className="admin-kpi-lbl">Wrong Attempts</div>
                      <div className="admin-kpi-val" style={{ color: '#dc2626' }}>{stats.wrongAttempts}</div>
                    </div>
                    <div className="admin-kpi-card">
                      <div className="admin-kpi-lbl">Attempt Accuracy</div>
                      <div className="admin-kpi-val" style={{ color: '#2563eb' }}>{stats.attemptAccuracy}%</div>
                    </div>
                  </div>

                  {/* Questions by Difficulty + Most Practised Subjects/Topics */}
                  <div className="admin-form-grid" style={{ marginBottom: 20 }}>
                    <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-soft)' }}>
                      <h3 style={{ fontSize: '0.95rem', color: '#0f2744', marginBottom: 10 }}>Questions by Difficulty</h3>
                      <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem' }}>
                        {stats.byDifficulty.map((d) => (
                          <div key={d.name} style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>{d.name}</span>
                            <strong>{d.count} MCQs</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-soft)' }}>
                      <h3 style={{ fontSize: '0.95rem', color: '#0f2744', marginBottom: 10 }}>Most Practised Subjects</h3>
                      {stats.mostPractisedSubjects.length === 0 ? (
                        <div style={{ fontSize: '0.82rem', color: '#64748b' }}>No student attempts recorded yet.</div>
                      ) : (
                        <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem' }}>
                          {stats.mostPractisedSubjects.slice(0, 5).map((s) => (
                            <div key={s.name || s.subject} style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>{s.name || s.subject}</span>
                              <strong>{s.attempts || s.count} attempts</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-soft)' }}>
                      <h3 style={{ fontSize: '0.95rem', color: '#0f2744', marginBottom: 10 }}>Topic Question Counts (Top 12)</h3>
                      <div style={{ display: 'grid', gap: 5, fontSize: '0.8rem', maxHeight: 150, overflowY: 'auto' }}>
                        {stats.byTopic.slice(0, 12).map((t) => (
                          <div key={t.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                            <strong style={{ flexShrink: 0 }}>{t.count} MCQs</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <h3 style={{ fontSize: '0.98rem', color: '#0f2744', marginBottom: 10 }}>Questions by Subject ({stats.byCategory.length})</h3>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {stats.byCategory.map((cat) => {
                      const pct = stats.total > 0 ? Math.round((cat.count / stats.total) * 100) : 0;
                      return (
                        <div key={cat.name}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                            <span>{cat.name}</span>
                            <span>{cat.count} MCQs ({pct}%)</span>
                          </div>
                          <div style={{ height: 8, background: '#e2e8f0', borderRadius: 9999, overflow: 'hidden' }}>
                            <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', background: 'linear-gradient(90deg, #1d4ed8, #f59e0b)' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB 1B: PUBLIC VIEW INSPECTOR UNDER ADMIN DASHBOARD */}
            {activeTab === 'public-view' && (
              <div style={{ display: 'grid', gap: 18 }}>
                <div className="quiz-card" style={{ border: '1.5px solid #2563eb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Eye size={20} color="#2563eb" />
                        <h1 style={{ fontSize: '1.28rem', color: '#0f2744', margin: 0 }}>
                          Public View Preview
                        </h1>
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                        Inspect the exact homepage, open subjects grid, interactive quiz arena, and level roadmap visitors see.
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { id: 'desktop', label: 'Desktop (100%)' },
                        { id: 'tablet', label: 'Tablet (768px)' },
                        { id: 'mobile', label: 'Mobile (390px)' },
                      ].map((vp) => (
                        <button
                          key={vp.id}
                          type="button"
                          className={publicViewport === vp.id ? 'btn btn-primary' : 'btn btn-secondary'}
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          onClick={() => setPublicViewport(vp.id)}
                        >
                          {vp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty & Public Action Audit Strip */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
                    {(() => {
                      const easyCnt = freeQuestions.filter((q) => q.difficulty === 'Easy' || q.difficulty === 'Simple').length;
                      const medCnt = freeQuestions.filter((q) => q.difficulty === 'Medium' || q.difficulty === 'Moderate').length;
                      const hardCnt = freeQuestions.filter((q) => q.difficulty === 'Hard' || q.difficulty === 'Difficult').length;
                      const advCnt = freeQuestions.filter((q) => q.difficulty === 'Very Difficult' || q.difficulty === 'Advanced').length;
                      return (
                        <>
                          <div className="card" style={{ padding: '10px 12px' }}>
                            <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700 }}>PUBLIC MCQs</div>
                            <strong style={{ fontSize: '1.2rem' }}>{allQuestions.length}</strong>
                          </div>
                          <div className="card" style={{ padding: '10px 12px' }}>
                            <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700 }}>EASY / SIMPLE</div>
                            <strong style={{ fontSize: '1.2rem', color: '#059669' }}>{easyCnt}</strong>
                          </div>
                          <div className="card" style={{ padding: '10px 12px' }}>
                            <div style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 700 }}>MEDIUM / MODERATE</div>
                            <strong style={{ fontSize: '1.2rem', color: '#2563eb' }}>{medCnt}</strong>
                          </div>
                          <div className="card" style={{ padding: '10px 12px' }}>
                            <div style={{ fontSize: '0.72rem', color: '#d97706', fontWeight: 700 }}>HARD / ADVANCED</div>
                            <strong style={{ fontSize: '1.2rem', color: '#d97706' }}>{hardCnt + advCnt}</strong>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div
                  style={{
                    margin: '0 auto',
                    width: '100%',
                    maxWidth: publicViewport === 'mobile' ? 390 : publicViewport === 'tablet' ? 768 : '100%',
                    border: '2px dashed #93c5fd',
                    borderRadius: 18,
                    overflow: 'hidden',
                    background: 'var(--bg)',
                  }}
                >
                  <PublicHomeView previewMode />
                </div>
              </div>
            )}

            {/* TAB 1B: ANALYTICS SYSTEM */}
            {activeTab === 'analytics' && (
              <AdminAnalyticsPanel
                adminEmail="urmilasamal100@gmail.com"
                allQuestions={allQuestions}
              />
            )}

            {activeTab === 'portals' && (
              <AdminPortalsManager
                portalSubjects={portalSubjects}
                onSaveSubjectConfig={(s, opts) => saveSubjectConfig(s, opts)}
                onDeleteSubjectConfig={(id) => deleteSubjectConfig(id)}
                pendingReviewQuestions={pendingReviewQuestions}
                onApproveDraft={(id, tier) => approveQuestionDraft(id, tier)}
                onRejectDraft={(id) => rejectQuestionDraft(id)}
              />
            )}

            {/* TAB 2: AI QUESTION STUDIO */}
            {activeTab === 'ai-gen' && (
              <div className="quiz-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Bot size={22} color="#d97706" />
                    <h1 style={{ fontSize: '1.35rem', color: '#0f2744' }}>
                      Quick AI GK Question Generator &amp; Publisher
                    </h1>
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#059669', background: '#ecfdf5', padding: '5px 10px', borderRadius: 9999 }}>
                    Auto-Cost Model • Duplicate Guard On • Settings Saved
                  </span>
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
                      <span>AI Provider (Gemini First)</span>
                      <select
                        className="filter-select"
                        value={genSettings.genProvider}
                        onChange={(e) => updateGenSettings({ genProvider: e.target.value })}
                      >
                        {AI_PROVIDERS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({aiConfigs[p.id]?.apiKey ? 'Key Set' : 'No Key'})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Main Category</span>
                      <select
                        className="filter-select"
                        value={genSettings.genMainCat}
                        onChange={(e) => handleGenMainCatChange(e.target.value)}
                      >
                        <option value={GEN_DEFAULTS.MAIN_CATEGORY}>{GEN_DEFAULTS.MAIN_CATEGORY}</option>
                        {MAIN_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Sub-Category</span>
                      <select
                        className="filter-select"
                        value={genSettings.genSubCat}
                        onChange={(e) => updateGenSettings({ genSubCat: e.target.value })}
                      >
                        <option value={GEN_DEFAULTS.SUB_CATEGORY}>{GEN_DEFAULTS.SUB_CATEGORY}</option>
                        {subCatOptions.map((sc) => (
                          <option key={sc} value={sc}>{sc}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Difficulty (Simple → Very Difficult)</span>
                      <select
                        className="filter-select"
                        value={genSettings.genDifficulty}
                        onChange={(e) => updateGenSettings({ genDifficulty: e.target.value })}
                      >
                        <option value={GEN_DEFAULTS.DIFFICULTY}>{GEN_DEFAULTS.DIFFICULTY}</option>
                        {DIFFICULTY_LEVELS.map((d) => (
                          <option key={d} value={d}>
                            {d} (+{DIFFICULTY_POINTS[d]} pts)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Target Age Group</span>
                      <select
                        className="filter-select"
                        value={genSettings.genAgeGroup}
                        onChange={(e) => updateGenSettings({ genAgeGroup: e.target.value })}
                      >
                        <option value={GEN_DEFAULTS.AGE_GROUP}>{GEN_DEFAULTS.AGE_GROUP}</option>
                        {AGE_GROUPS.map((ag) => (
                          <option key={ag} value={ag}>{ag}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Education Level</span>
                      <select
                        className="filter-select"
                        value={genSettings.genEduLevel}
                        onChange={(e) => updateGenSettings({ genEduLevel: e.target.value })}
                      >
                        <option value={GEN_DEFAULTS.EDUCATION_LEVEL}>{GEN_DEFAULTS.EDUCATION_LEVEL}</option>
                        {EDUCATION_LEVELS.map((ed) => (
                          <option key={ed} value={ed}>{ed}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Questions Count</span>
                      <select
                        className="filter-select"
                        value={genSettings.genCount}
                        onChange={(e) => updateGenSettings({ genCount: Number(e.target.value) })}
                      >
                        <option value={3}>3 MCQs</option>
                        <option value={5}>5 MCQs (Default)</option>
                        <option value={8}>8 MCQs</option>
                        <option value={10}>10 MCQs</option>
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Custom Sub-Topic (Optional)</span>
                      <input
                        className="filter-input"
                        placeholder="e.g. Algebra, Quantum Mechanics"
                        value={genSettings.genCustomTopic}
                        onChange={(e) => updateGenSettings({ genCustomTopic: e.target.value })}
                      />
                    </label>
                  </div>

                  <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
                    <input
                      className="filter-input"
                      placeholder="Optional AI instructions (e.g. Numericals, Current Affairs 2026)"
                      value={genSettings.genFocus}
                      onChange={(e) => updateGenSettings({ genFocus: e.target.value })}
                    />
                    <button type="submit" className="btn btn-primary" disabled={generating}>
                      {generating ? (
                        <>
                          <Loader2 size={16} className="spin-icon" /> Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles size={16} /> Generate MCQs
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
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={handlePublishSelected}
                          disabled={selectedDraftIds.length === 0}
                        >
                          <Send size={15} /> Publish Selected
                        </button>
                      </div>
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
                            <label style={{ display: 'flex', gap: 10, cursor: 'pointer' }}>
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
                                  {d.modelUsed && <span className="q-pill exam">{d.modelUsed}</span>}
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
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PRACTICE -> ADD MCQ (SUBJECT-WISE / STATE-WISE / EXAM-WISE) */}
            {(activeTab === 'manual-subject' ||
              activeTab === 'manual-state' ||
              activeTab === 'manual-exam' ||
              activeTab === 'manual-free' ||
              activeTab === 'manual-premium' ||
              activeTab === 'manual') && (
              <>
                <div className="quiz-card" style={{ marginBottom: 24, borderTop: '4px solid #059669' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <h1 style={{ fontSize: '1.3rem', color: '#0f2744', margin: 0 }}>
                        {editingId ? 'Edit MCQ' : 'Practice • Add MCQ'}
                      </h1>
                      <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#475569' }}>
                        Questions added under Subject-wise, State-wise, or Exam-wise appear automatically in both <strong>Practice</strong> and <strong>Mock Tests</strong>.
                      </p>
                    </div>
                    {editingId && (
                      <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>
                        Cancel
                      </button>
                    )}
                  </div>

                  {/* Three Separate Practice MCQ Entry Buttons */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                    <button
                      type="button"
                      className={`btn ${activeTab === 'manual-subject' || activeTab === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => applyManualPresetForTab('manual-subject')}
                    >
                      <BookOpen size={15} /> Subject-wise
                    </button>
                    <button
                      type="button"
                      className={`btn ${activeTab === 'manual-state' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => applyManualPresetForTab('manual-state')}
                    >
                      <MapPin size={15} /> State-wise
                    </button>
                    <button
                      type="button"
                      className={`btn ${activeTab === 'manual-exam' ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => applyManualPresetForTab('manual-exam')}
                    >
                      <GraduationCap size={15} /> Exam-wise
                    </button>
                  </div>

                  {savedMsg && (
                    <div style={{ background: '#ecfdf5', color: '#065f46', padding: 10, borderRadius: 8, marginBottom: 14, fontWeight: 700 }}>
                      {savedMsg}
                    </div>
                  )}
                  <form onSubmit={handleAddQuestion} style={{ display: 'grid', gap: 12 }}>
                    {activeTab === 'manual-state' ? (
                      <div className="admin-form-grid">
                        <select
                          className="filter-select"
                          value={manStateTag}
                          onChange={(e) => setManStateTag(e.target.value)}
                          aria-label="Select State or Union Territory"
                        >
                          <optgroup label="Indian States (28)">
                            {INDIAN_STATES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Union Territories (8)">
                            {INDIAN_UNION_TERRITORIES.map((ut) => (
                              <option key={ut} value={ut}>{ut}</option>
                            ))}
                          </optgroup>
                        </select>
                        <input
                          className="filter-input"
                          value="State Special GK (Practice + Mock Tests)"
                          readOnly
                          aria-label="Category Mapping"
                        />
                      </div>
                    ) : activeTab === 'manual-exam' ? (
                      <div className="admin-form-grid">
                        <select
                          className="filter-select"
                          value={manExamTag}
                          onChange={(e) => setManExamTag(e.target.value)}
                          aria-label="Select Indian Competitive Exam"
                        >
                          {INDIAN_EXAMS.filter((ex) => ex.id !== 'all').map((ex) => (
                            <option key={ex.id} value={ex.label}>{ex.label}</option>
                          ))}
                        </select>
                        <select className="filter-select" value={manMainCat} onChange={(e) => handleManMainCatChange(e.target.value)} aria-label="Select Subject">
                          {portalSubjects.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                        <select className="filter-select" value={manSubCat} onChange={(e) => setManSubCat(e.target.value)} aria-label="Select Sub-Subject">
                          {((portalSubjects.find((s) => s.name === manMainCat)?.topics || []).map((t) =>
                            typeof t === 'string' ? t : t.name
                          )).map((sc) => (
                            <option key={sc} value={sc}>{sc}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="admin-form-grid">
                        <select className="filter-select" value={manMainCat} onChange={(e) => handleManMainCatChange(e.target.value)} aria-label="Select Subject">
                          {portalSubjects.map((c) => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                        <select className="filter-select" value={manSubCat} onChange={(e) => setManSubCat(e.target.value)} aria-label="Select Sub-Subject">
                          {((portalSubjects.find((s) => s.name === manMainCat)?.topics || []).map((t) =>
                            typeof t === 'string' ? t : t.name
                          )).map((sc) => (
                            <option key={sc} value={sc}>{sc}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <input className="filter-input" placeholder="Question text *" value={question} onChange={(e) => setQuestion(e.target.value)} required />
                    <div className="options-grid">
                      <input className="filter-input" placeholder="Option A *" value={optA} onChange={(e) => setOptA(e.target.value)} required />
                      <input className="filter-input" placeholder="Option B *" value={optB} onChange={(e) => setOptB(e.target.value)} required />
                      <input className="filter-input" placeholder="Option C *" value={optC} onChange={(e) => setOptC(e.target.value)} required />
                      <input className="filter-input" placeholder="Option D *" value={optD} onChange={(e) => setOptD(e.target.value)} required />
                    </div>
                    <div className="filters-bar" style={{ padding: 0, border: 'none', marginBottom: 0 }}>
                      <select
                        className="filter-select"
                        value={correctIndex}
                        onChange={(e) => {
                          setCorrectIndex(e.target.value);
                          setSingleAiVerifyResult(null);
                        }}
                      >
                        <option value={0}>Correct: Option A</option>
                        <option value={1}>Correct: Option B</option>
                        <option value={2}>Correct: Option C</option>
                        <option value={3}>Correct: Option D</option>
                      </select>
                      <input
                        className="filter-input"
                        placeholder="Explanation"
                        value={explanation}
                        onChange={(e) => {
                          setExplanation(e.target.value);
                          setSingleAiVerifyResult(null);
                        }}
                      />
                      <button type="submit" className="btn btn-primary">
                        {editingId ? (
                          <><CheckCircle2 size={16} /> Save Changes</>
                        ) : autoCheckBeforePost ? (
                          <><ShieldCheck size={16} /> Auto Check &amp; Post MCQ</>
                        ) : (
                          <><Plus size={16} /> Add MCQ</>
                        )}
                      </button>
                    </div>

                    {/* LIVE AUTO QUALITY CHECK PANEL: GRAMMAR, ANSWER ACCURACY & DUPLICATE */}
                    <div
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: 12,
                        padding: 12,
                        display: 'grid',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span
                            className="q-pill"
                            style={{
                              background: singleQualityReport.grammar.status === 'pass' ? '#ecfdf5' : '#fef3c7',
                              color: singleQualityReport.grammar.status === 'pass' ? '#065f46' : '#92400e',
                              border: `1px solid ${singleQualityReport.grammar.status === 'pass' ? '#6ee7b7' : '#fcd34d'}`,
                            }}
                          >
                            Grammar: {singleQualityReport.grammar.status === 'pass' ? 'Clean' : `${singleQualityReport.grammar.issueCount} Issue(s)`}
                          </span>

                          <span
                            className="q-pill"
                            style={{
                              background:
                                singleQualityReport.accuracy.status === 'fail' || singleAiVerifyResult?.status === 'fail'
                                  ? '#fef2f2'
                                  : singleQualityReport.accuracy.status === 'warning'
                                  ? '#fef3c7'
                                  : '#ecfdf5',
                              color:
                                singleQualityReport.accuracy.status === 'fail' || singleAiVerifyResult?.status === 'fail'
                                  ? '#991b1b'
                                  : singleQualityReport.accuracy.status === 'warning'
                                  ? '#92400e'
                                  : '#065f46',
                              border: `1px solid ${
                                singleQualityReport.accuracy.status === 'fail' || singleAiVerifyResult?.status === 'fail'
                                  ? '#fca5a5'
                                  : singleQualityReport.accuracy.status === 'warning'
                                  ? '#fcd34d'
                                  : '#6ee7b7'
                              }`,
                            }}
                          >
                            Answer Accuracy:{' '}
                            {singleAiVerifyResult?.status === 'fail'
                              ? 'AI Mismatch'
                              : singleAiVerifyResult?.status === 'pass'
                              ? 'AI Verified'
                              : singleQualityReport.accuracy.status === 'fail'
                              ? 'Error / Mismatch'
                              : singleQualityReport.accuracy.status === 'warning'
                              ? 'Review'
                              : 'Verified'}
                          </span>

                          <span
                            className="q-pill"
                            style={{
                              background: singleQualityReport.duplicate.status === 'duplicate' ? '#fef2f2' : '#ecfdf5',
                              color: singleQualityReport.duplicate.status === 'duplicate' ? '#991b1b' : '#065f46',
                              border: `1px solid ${singleQualityReport.duplicate.status === 'duplicate' ? '#fca5a5' : '#6ee7b7'}`,
                            }}
                          >
                            Duplicate Check:{' '}
                            {singleQualityReport.duplicate.status === 'duplicate'
                              ? singleQualityReport.duplicate.duplicateType === 'exact_db'
                                ? 'Exact Duplicate'
                                : `${singleQualityReport.duplicate.duplicateMatch?.similarity || 90}% Similar`
                              : 'Unique'}
                          </span>
                        </div>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {singleQualityReport.grammar.hasAutoFix && (
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                              onClick={handleApplySingleGrammarFix}
                            >
                              <Sparkles size={13} /> Auto-Fix Grammar
                            </button>
                          )}
                          {singleQualityReport.accuracy.suggestedCorrectIndex !== null && (
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '0.76rem', color: '#1d4ed8' }}
                              onClick={() => setCorrectIndex(singleQualityReport.accuracy.suggestedCorrectIndex)}
                            >
                              Switch Answer to Option {['A', 'B', 'C', 'D'][singleQualityReport.accuracy.suggestedCorrectIndex]}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                            disabled={runningSingleAiCheck}
                            onClick={handleRunSingleAiCheck}
                          >
                            {runningSingleAiCheck ? (
                              <><Loader2 size={13} className="spin-icon" /> AI Checking...</>
                            ) : (
                              <><Bot size={13} /> AI Fact &amp; Grammar Check</>
                            )}
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.78rem', color: '#334155' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 700 }}>
                          <input
                            type="checkbox"
                            checked={autoCheckBeforePost}
                            onChange={(e) => setAutoCheckBeforePost(e.target.checked)}
                          />
                          Auto-check Grammar, Accuracy &amp; Duplicates before posting
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 700 }}>
                          <input
                            type="checkbox"
                            checked={autoFixGrammarOnPost}
                            onChange={(e) => setAutoFixGrammarOnPost(e.target.checked)}
                          />
                          Auto-fix minor grammar/punctuation on post
                        </label>
                      </div>

                      {(singleQualityReport.grammar.issues.length > 0 ||
                        singleQualityReport.accuracy.issues.length > 0 ||
                        singleQualityReport.duplicate.status === 'duplicate' ||
                        singleAiVerifyResult) &&
                        question.trim().length > 0 && (
                          <div style={{ display: 'grid', gap: 4, fontSize: '0.78rem', color: '#475569' }}>
                            {singleQualityReport.grammar.issues.slice(0, 3).map((iss, idx) => (
                              <div key={`g-${idx}`}>• Grammar: {iss}</div>
                            ))}
                            {singleQualityReport.accuracy.issues.map((iss, idx) => (
                              <div key={`a-${idx}`} style={{ color: singleQualityReport.accuracy.status === 'fail' ? '#b91c1c' : '#92400e', fontWeight: 700 }}>
                                • Accuracy: {iss}
                              </div>
                            ))}
                            {singleQualityReport.duplicate.status === 'duplicate' && (
                              <div style={{ color: '#b91c1c', fontWeight: 700 }}>
                                • Duplicate: {singleQualityReport.duplicate.message}
                              </div>
                            )}
                            {singleAiVerifyResult && (
                              <div style={{ color: singleAiVerifyResult.status === 'fail' ? '#b91c1c' : '#065f46', fontWeight: 700 }}>
                                • AI Check ({singleAiVerifyResult.provider}): {singleAiVerifyResult.factualNote || 'Verified'}
                                {singleAiVerifyResult.suggestedCorrectIndex !== null &&
                                  singleAiVerifyResult.suggestedCorrectIndex !== Number(correctIndex) && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary"
                                      style={{ marginLeft: 8, padding: '2px 8px', fontSize: '0.72rem' }}
                                      onClick={() => {
                                        setCorrectIndex(singleAiVerifyResult.suggestedCorrectIndex);
                                        if (!explanation.trim() && singleAiVerifyResult.suggestedExplanation) {
                                          setExplanation(singleAiVerifyResult.suggestedExplanation);
                                        }
                                      }}
                                    >
                                      Apply AI Answer (Option {['A', 'B', 'C', 'D'][singleAiVerifyResult.suggestedCorrectIndex]})
                                    </button>
                                  )}
                                {singleAiVerifyResult.correctedQuestion &&
                                  singleAiVerifyResult.correctedQuestion !== question.trim() && (
                                    <button
                                      type="button"
                                      className="btn btn-secondary"
                                      style={{ marginLeft: 8, padding: '2px 8px', fontSize: '0.72rem' }}
                                      onClick={() => {
                                        setQuestion(singleAiVerifyResult.correctedQuestion);
                                        if (singleAiVerifyResult.correctedOptions?.length === 4) {
                                          setOptA(singleAiVerifyResult.correctedOptions[0]);
                                          setOptB(singleAiVerifyResult.correctedOptions[1]);
                                          setOptC(singleAiVerifyResult.correctedOptions[2]);
                                          setOptD(singleAiVerifyResult.correctedOptions[3]);
                                        }
                                      }}
                                    >
                                      Apply AI Grammar
                                    </button>
                                  )}
                              </div>
                            )}
                          </div>
                        )}

                      {singleCheckBlockError && (
                        <div
                          style={{
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#991b1b',
                            borderRadius: 8,
                            padding: '8px 12px',
                            fontSize: '0.8rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 8,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                            <AlertTriangle size={15} /> {singleCheckBlockError}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#b91c1c' }}
                            onClick={() => handleAddQuestion(null, { bypassChecks: true })}
                          >
                            Post Anyway (Override)
                          </button>
                        </div>
                      )}
                    </div>
                  </form>
                </div>

                <div className="quiz-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <h2 style={{ fontSize: '1.15rem', color: '#0f2744' }}>
                      Manage Subjects, Subcategories &amp; MCQs ({filteredBank.length})
                    </h2>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setBankSearch((s) => s.trim());
                    }}
                    className="admin-form-grid"
                    style={{ marginBottom: 16 }}
                  >
                    <select className="filter-select" value={bankFilter} onChange={(e) => setBankFilter(e.target.value)}>
                      <option value="all">All Sources ({allQuestions.length})</option>
                      <option value="ai">AI Generated ({stats.aiCount})</option>
                      <option value="admin">Admin Manual ({stats.manualCount})</option>
                      <option value="builtin">Starter Bank</option>
                    </select>
                    <select
                      className="filter-select"
                      value={bankMainCat}
                      onChange={(e) => {
                        setBankMainCat(e.target.value);
                        setBankSubCat('All Subcategories');
                      }}
                    >
                      <option value="All Subjects">All Subjects</option>
                      {MAIN_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <select className="filter-select" value={bankSubCat} onChange={(e) => setBankSubCat(e.target.value)}>
                      <option value="All Subcategories">All Subcategories</option>
                      {(bankMainCat !== 'All Subjects' && CATEGORY_TREE[bankMainCat]
                        ? CATEGORY_TREE[bankMainCat]
                        : Object.values(CATEGORY_TREE).flat()
                      ).map((sc) => (
                        <option key={sc} value={sc}>{sc}</option>
                      ))}
                    </select>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="filter-input"
                        placeholder="Search subject, topic, MCQ..."
                        value={bankSearch}
                        onChange={(e) => setBankSearch(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary" style={{ padding: '10px 14px', flexShrink: 0 }} aria-label="Search Question Bank">
                        <Search size={15} />
                      </button>
                    </div>
                  </form>

                  {filteredBank.length === 0 ? (
                    <div style={{ color: '#64748b', fontSize: '0.9rem', padding: '16px 0' }}>
                      No MCQs match this subject/subcategory filter yet.
                    </div>
                  ) : (
                    filteredBank.map((q) => (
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
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                            <strong style={{ color: '#0f2744' }}>{q.question}</strong>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                            {q.mainCategory || q.subject} › {q.subCategory || q.subject}
                            {q.stateTag ? ` • State: ${q.stateTag}` : ''}
                            {q.exam && q.exam !== 'Subject Practice' && q.exam !== 'State GK / PSC' && q.exam !== 'All Exams' && q.exam !== 'General Practice' ? ` • Exam: ${q.exam}` : ''}
                            {q.generatedBy ? ` • AI: ${q.generatedBy.toUpperCase()}` : ''}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                          <button type="button" className="btn btn-secondary" onClick={() => handleEditQuestion(q)} aria-label="Edit question" title="Edit MCQ">
                            <Pencil size={15} color="#2563eb" />
                          </button>
                          <button type="button" className="btn btn-secondary" onClick={() => deleteCustomQuestion(q.id)} aria-label="Delete question" title="Delete MCQ">
                            <Trash2 size={15} color="#ef4444" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {/* TAB 3B: BULK QUESTION IMPORT WORKSPACE */}
            {activeTab === 'bulk-import' && (
              <AdminBulkImport onOpenManageAll={() => applyManualPresetForTab('manage-questions')} />
            )}

            {/* TAB 3C: MANAGE ALL QUESTIONS WORKSPACE (SINGLE + BULK + DRAFTS + STARTER) */}
            {activeTab === 'manage-questions' && (
              <AdminManageQuestions
                onOpenBulkImport={() => applyManualPresetForTab('bulk-import')}
                onOpenSingleAdd={() => applyManualPresetForTab('manual-subject')}
              />
            )}

            {/* TAB 4: AI API PROVIDERS */}
            {activeTab === 'providers' && (
              <div className="quiz-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <KeyRound size={20} color="#1d4ed8" />
                  <h1 style={{ fontSize: '1.35rem', color: '#0f2744' }}>
                    AI API Integration, Live Models &amp; Connection Tester
                  </h1>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 16 }}>
                  Google Gemini is prioritized first. Click <strong>Fetch Live Models</strong> to load the newest available models (like <code>gemini-3.5-flash-lite</code>). During generation, the system automatically chooses the lowest-token-cost suitable model.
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
                  <div className="admin-form-grid">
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
                      {modelChoices.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleFetchModels(activeProviderMeta.id)}
                      disabled={fetchingModels === activeProviderMeta.id}
                    >
                      <RefreshCw size={15} className={fetchingModels === activeProviderMeta.id ? 'spin-icon' : ''} />
                      <span>{fetchingModels === activeProviderMeta.id ? 'Fetching...' : 'Fetch Live Models'}</span>
                    </button>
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
            )}

            {/* TAB 5: SEO SITEMAP & SEARCH ENGINE PING */}
            {activeTab === 'seo' && (
                <div className="quiz-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <Globe size={20} color="#0284c7" />
                  <h1 style={{ fontSize: '1.35rem', color: '#0f2744' }}>
                    SEO Sitemap XML ({sitemapUrlsCount} Indexed URLs) &amp; Google Indexing Center
                  </h1>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 14 }}>
                  Your site serves canonical <code>&lt;link rel=&quot;canonical&quot;&gt;</code> tags, JSON-LD schema, <code>/robots.txt</code>, <code>/sitemap.xml</code>, IndexNow key, and Google Search Console verification (meta tag + HTML file).
                </p>

                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: 14, marginBottom: 16, fontSize: '0.84rem', color: '#1e3a8a' }}>
                  <strong>Note on Google Indexing:</strong> Google discontinued anonymous sitemap ping URLs globally. After deploying updates, use the button below to notify IndexNow (Bing/DuckDuckGo/Yandex) AND open Google Search Console to click <strong>Sitemaps → Submit <code>sitemap.xml</code></strong> or <strong>URL Inspection → Request Indexing</strong>.
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: pingResults.length ? 12 : 0 }}>
                  <button type="button" className="btn btn-primary" onClick={handlePingSearchEngines} disabled={pinging}>
                    <Send size={15} /> {pinging ? 'Submitting...' : 'Submit URLs via IndexNow'}
                  </button>
                  <a
                    href="https://search.google.com/search-console?resource_id=https%3A%2F%2Fgktest.io%2F"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-gold"
                  >
                    <Globe size={15} /> Open Google Search Console
                  </a>
                  <button type="button" className="btn btn-secondary" onClick={handleDownloadSitemap}>
                    <Download size={15} /> Download sitemap.xml
                  </button>
                </div>
                {pingResults.length > 0 && (
                  <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
                    {pingResults.map((r) => (
                      <div key={r.name} style={{ fontSize: '0.84rem', color: r.ok ? '#065f46' : '#991b1b', display: 'flex', gap: 8, alignItems: 'center' }}>
                        <CheckCircle2 size={14} />
                        <strong>{r.name}:</strong> {r.note}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: RESEND EMAIL STUDIO */}
            {activeTab === 'email' && (
              <div className="quiz-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <Mail size={20} color="#7c3aed" />
                  <h1 style={{ fontSize: '1.35rem', color: '#0f2744' }}>
                    Resend Email API &amp; Branded Templates
                  </h1>
                </div>
                <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: 14 }}>
                  Powers automated branded emails for <strong>Win/Level-Up</strong>, <strong>Password Reset</strong>, <strong>Contact Us</strong>, <strong>Subscribe</strong>, and <strong>Signup</strong>. You can also set <code>RESEND_API_KEY</code> in Cloudflare Worker Secrets.
                </p>
                <div className="admin-form-grid" style={{ marginBottom: 12 }}>
                  <input
                    type="password"
                    className="filter-input"
                    placeholder="Resend API Key (re_...)"
                    value={resendCfg.apiKey}
                    onChange={(e) => handleSaveResend('apiKey', e.target.value)}
                  />
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="From Email (e.g. GK India Academy <noreply@gktest.io>)"
                    value={resendCfg.fromEmail}
                    onChange={(e) => handleSaveResend('fromEmail', e.target.value)}
                  />
                  <input
                    type="email"
                    className="filter-input"
                    placeholder="Admin Notification Email"
                    value={resendCfg.adminEmail}
                    onChange={(e) => handleSaveResend('adminEmail', e.target.value)}
                  />
                </div>
                <div className="admin-form-grid">
                  <select className="filter-select" value={testTemplateType} onChange={(e) => setTestTemplateType(e.target.value)}>
                    <option value="win">Template: User Win / Level-Up</option>
                    <option value="reset">Template: Password Reset</option>
                    <option value="contact">Template: Contact Us Confirmation</option>
                    <option value="subscribe">Template: Newsletter Subscribe</option>
                    <option value="signup">Template: New Aspirant Signup</option>
                  </select>
                  <input
                    type="email"
                    className="filter-input"
                    placeholder="Recipient Email for Test"
                    value={testEmailTo}
                    onChange={(e) => setTestEmailTo(e.target.value)}
                  />
                  <button type="button" className="btn btn-primary" onClick={handleSendTestTemplate} disabled={sendingTestEmail}>
                    <Send size={15} /> {sendingTestEmail ? 'Sending...' : 'Send Test Branded Email'}
                  </button>
                </div>
                {emailTestStatus && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: 10,
                      borderRadius: 8,
                      fontWeight: 600,
                      background: emailTestStatus.ok ? '#ecfdf5' : '#fef2f2',
                      color: emailTestStatus.ok ? '#065f46' : '#991b1b',
                    }}
                  >
                    {emailTestStatus.msg}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
