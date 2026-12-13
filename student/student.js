/**
 * GKTEST ACADEMY — ASPIRANT STUDENT PORTAL CONTROLLER
 * Integrates Supabase Authentication, Student Profiles, Subject-Wise MCQs,
 * Cloud Bookmarks, Practice History, and 1-Minute Rapid Sprint Daily Challenge.
 */
(function () {
  'use strict';

  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;

  const state = {
    sqliteMode: false,
    supabase: null,
    user: null,
    profile: null,
    topics: [],
    questions: [],
    bookmarks: [], // array of { id, question_id, created_at }
    attempts: [],  // array of { id, question_id, selected_answer, is_correct, created_at }
    challenge: null,
    challengeResult: null,
    challengeHistory: [],
    sprint: {
      active: false,
      timerId: null,
      secondsLeft: 60,
      index: 0,
      questions: [],
      answers: []
    }
  };

  // --- 1. Supabase Config & Client Initialization ---
  async function loadSupabaseConfig() {
    if (window.__ENV && window.__ENV.SUPABASE_URL && window.__ENV.SUPABASE_ANON_KEY &&
        !window.__ENV.SUPABASE_URL.includes('your-project-id') &&
        !window.__ENV.SUPABASE_ANON_KEY.includes('your-anon-key')) {
      return {
        url: window.__ENV.SUPABASE_URL.trim(),
        anonKey: window.__ENV.SUPABASE_ANON_KEY.trim()
      };
    }

    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.SUPABASE_URL && data.SUPABASE_ANON_KEY &&
            !data.SUPABASE_URL.includes('your-project-id') &&
            !data.SUPABASE_ANON_KEY.includes('your-anon-key')) {
          return {
            url: data.SUPABASE_URL.trim(),
            anonKey: data.SUPABASE_ANON_KEY.trim()
          };
        }
      }
    } catch (_) {
      // Static host without /api/config
    }
    return null;
  }

  async function checkSqliteBackend() {
    try {
      const res = await fetch('/api/sqlite/health', { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        return Boolean(d && d.ok);
      }
    } catch (_) {}
    return false;
  }

  async function sqliteFetch(url, options = {}) {
    const token = localStorage.getItem('GK_SQLITE_STUDENT_TOKEN') || sessionStorage.getItem('GK_SQLITE_STUDENT_TOKEN') || '';
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const res = await fetch(url, Object.assign({}, options, { headers }));
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  async function initSupabase(persistSession = true) {
    const cfg = await loadSupabaseConfig();
    if (!cfg) return null;
    if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
      return null;
    }
    return window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: persistSession ? window.localStorage : window.sessionStorage
      }
    });
  }

  // --- 2. UI Helpers ---
  function showAlert(id, type, message) {
    const el = document.getElementById(id);
    if (!el) return;
    const icon = type === 'error' ? 'fa-circle-exclamation' : type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation';
    el.className = `student-alert show ${type}`;
    el.innerHTML = `<i class="fas ${icon}" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
  }

  function hideAlert(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'student-alert';
    el.innerHTML = '';
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setButtonLoading(btn, isLoading, defaultHtml) {
    if (!btn) return;
    if (isLoading) {
      btn.disabled = true;
      btn.dataset.origHtml = btn.innerHTML;
      btn.innerHTML = '<span class="student-btn-spinner"></span> <span>Please wait...</span>';
    } else {
      btn.disabled = false;
      btn.innerHTML = defaultHtml || btn.dataset.origHtml || btn.innerHTML;
    }
  }

  function initMobileDrawer() {
    const hamburgerBtn = document.getElementById('hamburgerBtn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    const drawerOverlay = document.getElementById('drawerOverlay');
    const drawerCloseBtn = document.getElementById('drawerCloseBtn');
    const closeDrawer = () => {
      if (mobileDrawer) mobileDrawer.classList.remove('active');
      if (drawerOverlay) drawerOverlay.classList.remove('active');
      document.body.style.overflow = '';
    };
    if (hamburgerBtn) {
      hamburgerBtn.addEventListener('click', () => {
        mobileDrawer.classList.add('active');
        drawerOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    }
    if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);
    if (drawerOverlay) drawerOverlay.addEventListener('click', closeDrawer);
  }

  function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-toggle-pw');
        const input = document.getElementById(targetId);
        if (!input) return;
        const isPw = input.type === 'password';
        input.type = isPw ? 'text' : 'password';
        btn.innerHTML = isPw ? '<i class="far fa-eye-slash"></i>' : '<i class="far fa-eye"></i>';
        btn.setAttribute('aria-label', isPw ? 'Hide password' : 'Show password');
      });
    });
  }

  function initAuthTabs() {
    const tabs = document.querySelectorAll('[data-auth-tab]');
    const panels = {
      signin: document.getElementById('authPanelSignin'),
      register: document.getElementById('authPanelRegister'),
      saved: document.getElementById('authPanelSaved')
    };
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-auth-tab');
        tabs.forEach((t) => {
          t.classList.toggle('active', t === tab);
          t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        });
        Object.keys(panels).forEach((k) => {
          if (panels[k]) panels[k].classList.toggle('active', k === target);
        });
      });
    });
  }

  function switchDashTab(target) {
    document.querySelectorAll('[data-dash-tab]').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-dash-tab') === target);
    });
    const map = {
      overview: 'dashPanelOverview',
      practice: 'dashPanelPractice',
      challenge: 'dashPanelChallenge',
      bookmarks: 'dashPanelBookmarks',
      history: 'dashPanelHistory'
    };
    Object.keys(map).forEach((k) => {
      const el = document.getElementById(map[k]);
      if (el) el.classList.toggle('active', k === target);
    });
  }

  function initDashTabs() {
    document.querySelectorAll('[data-dash-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchDashTab(btn.getAttribute('data-dash-tab')));
    });
  }

  // --- 3. Auth Flows ---
  function initAuthForms() {
    const loginForm = document.getElementById('studentLoginForm');
    const registerForm = document.getElementById('studentRegisterForm');
    const forgotBtn = document.getElementById('forgotPasswordBtn');
    const forgotBox = document.getElementById('forgotPasswordBox');
    const cancelResetBtn = document.getElementById('cancelResetBtn');
    const sendResetBtn = document.getElementById('sendResetBtn');
    const logoutBtn = document.getElementById('studentLogoutBtn');

    if (forgotBtn && forgotBox) {
      forgotBtn.addEventListener('click', () => {
        forgotBox.style.display = forgotBox.style.display === 'none' ? 'block' : 'none';
      });
    }
    if (cancelResetBtn && forgotBox) {
      cancelResetBtn.addEventListener('click', () => {
        forgotBox.style.display = 'none';
      });
    }
    if (sendResetBtn) {
      sendResetBtn.addEventListener('click', async () => {
        hideAlert('signinAlert');
        const email = document.getElementById('resetEmailInput')?.value?.trim() || '';
        if (!EMAIL_REGEX.test(email)) {
          showAlert('signinAlert', 'error', 'Please enter a valid registered email address for password recovery.');
          return;
        }
        if (!state.supabase) {
          showAlert('signinAlert', 'warning', 'Supabase authentication is not configured yet in this environment.');
          return;
        }
        const { error } = await state.supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/student/'
        });
        if (error) {
          showAlert('signinAlert', 'error', error.message || 'Could not send password reset email.');
        } else {
          showAlert('signinAlert', 'success', 'Password reset instructions have been sent to ' + email + '.');
          if (forgotBox) forgotBox.style.display = 'none';
        }
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert('signinAlert');
        const identifier = document.getElementById('loginIdentifier').value.trim();
        const password = document.getElementById('loginPassword').value;
        const keepSignedIn = document.getElementById('keepSignedIn').checked;
        const submitBtn = document.getElementById('loginSubmitBtn');

        if (!identifier) {
          showAlert('signinAlert', 'error', 'Please enter your email address or mobile number.');
          return;
        }

        if (!state.sqliteMode && !state.supabase) {
          showAlert('signinAlert', 'warning', 'Supabase authentication is not configured yet. Set SUPABASE_URL and SUPABASE_ANON_KEY to sign in.');
          return;
        }

        // Check if identifier is phone vs email
        const isEmail = EMAIL_REGEX.test(identifier);
        const normalizedPhone = identifier.replace(/[\s-]/g, '');
        const isPhone = !isEmail && PHONE_REGEX.test(normalizedPhone);

        if (!isEmail && !isPhone) {
          showAlert('signinAlert', 'error', 'Please enter a valid email address or mobile number with country code (e.g. +919876543210).');
          return;
        }

        if (isPhone) {
          setButtonLoading(submitBtn, true);
          const { error } = await state.supabase.auth.signInWithOtp({ phone: normalizedPhone });
          setButtonLoading(submitBtn, false);
          if (error) {
            showAlert('signinAlert', 'error', 'Phone OTP login is not enabled on this Supabase project (' + error.message + '). Please sign in with Email & Password.');
          } else {
            showAlert('signinAlert', 'success', 'OTP sent to ' + normalizedPhone + '. Please check your SMS messages.');
          }
          return;
        }

        if (!password) {
          showAlert('signinAlert', 'error', 'Please enter your password.');
          return;
        }

        if (state.sqliteMode) {
          setButtonLoading(submitBtn, true);
          const res = await sqliteFetch('/api/student/login', {
            method: 'POST',
            body: JSON.stringify({ email: identifier, password })
          });
          setButtonLoading(submitBtn, false);
          if (!res.ok || !res.data.user) {
            showAlert('signinAlert', 'error', res.data.error || 'Invalid email or password.');
            return;
          }
          const store = keepSignedIn ? localStorage : sessionStorage;
          store.setItem('GK_SQLITE_STUDENT_TOKEN', res.data.session.access_token);
          await onAuthenticated(res.data.user);
          return;
        }

        // Re-init client if keepSignedIn preference differs
        state.supabase = await initSupabase(keepSignedIn);
        setButtonLoading(submitBtn, true);
        const { data, error } = await state.supabase.auth.signInWithPassword({
          email: identifier,
          password
        });
        setButtonLoading(submitBtn, false);

        if (error) {
          showAlert('signinAlert', 'error', error.message || 'Invalid email or password.');
          return;
        }
        if (data?.user) {
          await onAuthenticated(data.user);
        }
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert('registerAlert');

        const fullName = document.getElementById('regFullName').value.trim();
        const targetExam = document.getElementById('regTargetExam').value;
        const identifier = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPw = document.getElementById('regConfirmPassword').value;
        const acceptTerms = document.getElementById('regAcceptTerms').checked;
        const submitBtn = document.getElementById('registerSubmitBtn');

        if (fullName.length < 2) {
          showAlert('registerAlert', 'error', 'Please enter your full name (at least 2 characters).');
          return;
        }
        if (!EMAIL_REGEX.test(identifier)) {
          const normalizedPhone = identifier.replace(/[\s-]/g, '');
          if (PHONE_REGEX.test(normalizedPhone)) {
            showAlert('registerAlert', 'warning', 'Phone-only registration requires SMS OTP provider setup in Supabase. Please register using your Email Address.');
            return;
          }
          showAlert('registerAlert', 'error', 'Please enter a valid email address.');
          return;
        }
        if (password.length < 6) {
          showAlert('registerAlert', 'error', 'Password must be at least 6 characters long.');
          return;
        }
        if (password !== confirmPw) {
          showAlert('registerAlert', 'error', 'Passwords do not match. Please re-enter carefully.');
          return;
        }
        if (!acceptTerms) {
          showAlert('registerAlert', 'error', 'Please accept the Terms & Conditions and Privacy Policy to continue.');
          return;
        }

        if (!state.sqliteMode && !state.supabase) {
          showAlert('registerAlert', 'warning', 'Supabase authentication is not configured yet. Configure SUPABASE_URL and SUPABASE_ANON_KEY to create accounts.');
          return;
        }

        if (state.sqliteMode) {
          setButtonLoading(submitBtn, true);
          const res = await sqliteFetch('/api/student/register', {
            method: 'POST',
            body: JSON.stringify({ full_name: fullName, target_exam: targetExam, email: identifier, password })
          });
          setButtonLoading(submitBtn, false);
          if (!res.ok || !res.data.user) {
            showAlert('registerAlert', 'error', res.data.error || 'Unable to create account.');
            return;
          }
          localStorage.setItem('GK_SQLITE_STUDENT_TOKEN', res.data.session.access_token);
          await onAuthenticated(res.data.user);
          return;
        }

        setButtonLoading(submitBtn, true);
        const { data, error } = await state.supabase.auth.signUp({
          email: identifier,
          password,
          options: {
            data: {
              full_name: fullName,
              target_exam: targetExam,
              role: 'student'
            },
            emailRedirectTo: window.location.origin + '/student/'
          }
        });
        setButtonLoading(submitBtn, false);

        if (error) {
          showAlert('registerAlert', 'error', error.message || 'Unable to create account.');
          return;
        }

        // Check if Supabase returned identities empty (duplicate email when email confirmation is on)
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          showAlert('registerAlert', 'error', 'An account with this email already exists. Please sign in instead.');
          return;
        }

        if (data?.session && data?.user) {
          await ensureStudentProfile(data.user, fullName, targetExam);
          await onAuthenticated(data.user);
        } else {
          showAlert('registerAlert', 'success', 'Account created! Please check your email (' + identifier + ') and click the verification link before signing in.');
          registerForm.reset();
        }
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        if (state.sprint.timerId) clearInterval(state.sprint.timerId);
        if (state.sqliteMode) {
          await sqliteFetch('/api/student/logout', { method: 'POST' }).catch(() => null);
          localStorage.removeItem('GK_SQLITE_STUDENT_TOKEN');
          sessionStorage.removeItem('GK_SQLITE_STUDENT_TOKEN');
        } else if (state.supabase) {
          await state.supabase.auth.signOut();
        }
        state.user = null;
        state.profile = null;
        document.getElementById('studentDashboard').style.display = 'none';
        document.getElementById('studentSessionBar').style.display = 'none';
        document.getElementById('studentAuthShell').style.display = 'block';
        document.getElementById('portalHeroHeading').textContent = 'GKTest Student Portal';
        document.getElementById('portalHeroSubtitle').textContent = 'GKTest Academy • Personalized Learning & Bookmarks';
      });
    }
  }

  async function ensureStudentProfile(user, fallbackName, fallbackExam) {
    if (state.sqliteMode) {
      return {
        id: user.id,
        full_name: user.full_name || user.user_metadata?.full_name || 'Aspirant',
        target_exam: user.target_exam || user.user_metadata?.target_exam || 'UPSC Civil Services Examination'
      };
    }
    if (!state.supabase || !user) return null;
    const { data: existing } = await state.supabase
      .from('student_profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (existing) return existing;

    const fullName = fallbackName || user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : 'Aspirant');
    const targetExam = fallbackExam || user.user_metadata?.target_exam || 'UPSC Civil Services Examination';

    const { data: inserted } = await state.supabase
      .from('student_profiles')
      .upsert({
        id: user.id,
        full_name: fullName,
        email: user.email || null,
        target_exam: targetExam
      })
      .select()
      .single();

    return inserted || { id: user.id, full_name: fullName, target_exam: targetExam };
  }

  // --- 4. Authenticated Dashboard Data Loading ---
  async function onAuthenticated(user) {
    state.user = user;
    document.getElementById('studentAuthShell').style.display = 'none';
    document.getElementById('studentDashboard').style.display = 'block';
    document.getElementById('studentSessionBar').style.display = 'flex';

    state.profile = await ensureStudentProfile(user);
    const displayName = state.profile?.full_name || user.user_metadata?.full_name || 'Aspirant';
    const targetExam = state.profile?.target_exam || 'UPSC Civil Services Examination';

    document.getElementById('portalHeroHeading').textContent = `Welcome, ${displayName}`;
    document.getElementById('portalHeroSubtitle').textContent = 'GKTest Academy • GKTest Student Dashboard';
    document.getElementById('heroTargetExamPill').innerHTML = `<i class="fas fa-bullseye"></i> Target: ${escapeHtml(targetExam)}`;

    const examSel = document.getElementById('profileTargetExamSelect');
    if (examSel) examSel.value = targetExam;

    await loadDashboardData();
  }

  async function loadDashboardData() {
    if (state.sqliteMode) {
      const res = await sqliteFetch('/api/student/dashboard');
      if (!res.ok) return;
      const d = res.data;
      state.topics = d.topics || [];
      state.questions = d.questions || [];
      state.bookmarks = d.bookmarks || [];
      state.attempts = d.attempts || [];
      state.challenge = d.challenge || null;
      state.challengeHistory = d.challengeHistory || [];
      state.challengeResult = state.challenge
        ? state.challengeHistory.find((r) => r.challenge_id === state.challenge.id) || null
        : null;
      populateTopicFilters();
      renderStats();
      renderRecommendedPractice();
      renderPracticeList();
      renderBookmarksSection();
      renderHistorySections();
      renderChallengeStage();
      return;
    }

    if (!state.supabase || !state.user) return;

    const today = new Date().toISOString().slice(0, 10);

    const [topicsRes, questionsRes, bookmarksRes, attemptsRes, challengeRes, challengeHistRes] = await Promise.all([
      state.supabase.from('topics').select('*').eq('status', 'published').order('title'),
      state.supabase.from('questions').select('*').eq('status', 'published').order('created_at', { ascending: false }),
      state.supabase.from('bookmarks').select('*').eq('student_id', state.user.id).order('created_at', { ascending: false }),
      state.supabase.from('practice_attempts').select('*').eq('student_id', state.user.id).order('created_at', { ascending: false }),
      state.supabase.from('daily_challenges').select('*').eq('challenge_date', today).maybeSingle(),
      state.supabase.from('challenge_results').select('*').eq('student_id', state.user.id).order('created_at', { ascending: false })
    ]);

    state.topics = topicsRes.data || [];
    state.questions = (questionsRes.data || []).map((q) => ({
      ...q,
      options: Array.isArray(q.options) ? q.options : (typeof q.options === 'string' ? JSON.parse(q.options) : [])
    }));
    state.bookmarks = bookmarksRes.data || [];
    state.attempts = attemptsRes.data || [];
    state.challenge = challengeRes.data || null;
    state.challengeHistory = challengeHistRes.data || [];

    if (state.challenge) {
      state.challengeResult = state.challengeHistory.find((r) => r.challenge_id === state.challenge.id) || null;
    } else {
      state.challengeResult = null;
    }

    populateTopicFilters();
    renderStats();
    renderRecommendedPractice();
    renderPracticeList();
    renderBookmarksSection();
    renderHistorySections();
    renderChallengeStage();
  }

  function calculateStreak() {
    const dates = new Set();
    state.attempts.forEach((a) => {
      if (a.created_at) dates.add(a.created_at.slice(0, 10));
    });
    state.challengeHistory.forEach((c) => {
      if (c.created_at) dates.add(c.created_at.slice(0, 10));
    });
    if (dates.size === 0) return 0;

    let streak = 0;
    const cursor = new Date();
    // If today has no activity yet, check starting from yesterday
    if (!dates.has(cursor.toISOString().slice(0, 10))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (dates.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function renderStats() {
    const total = state.attempts.length;
    const correct = state.attempts.filter((a) => a.is_correct).length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const saved = state.bookmarks.length;
    const streak = calculateStreak();

    document.getElementById('statTotalPracticed').textContent = total;
    document.getElementById('statCorrectAnswers').textContent = correct;
    document.getElementById('statAccuracy').textContent = accuracy + '%';
    document.getElementById('statSavedCount').textContent = saved;
    document.getElementById('statStreak').textContent = `${streak} Day${streak === 1 ? '' : 's'}`;
    document.getElementById('dashBookmarkBadge').textContent = saved;
    document.getElementById('savedSectionCount').textContent = saved;
    document.getElementById('authSavedCount').textContent = saved;
  }

  // --- 5. Subject & Topic Filters + MCQ Cards ---
  function populateTopicFilters() {
    const subjectSel = document.getElementById('practiceSubjectSelect');
    const topicSel = document.getElementById('practiceTopicSelect');
    const bmSubjSel = document.getElementById('bookmarkSubjectFilter');
    const bmTopicSel = document.getElementById('bookmarkTopicFilter');

    if (topicSel) {
      const selectedSubj = subjectSel ? subjectSel.value : 'all';
      const filteredTopics = selectedSubj === 'all'
        ? state.topics
        : state.topics.filter((t) => t.subject === selectedSubj);
      topicSel.innerHTML = '<option value="all">All Topics</option>' +
        filteredTopics.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.title)}</option>`).join('');
    }

    if (bmSubjSel) {
      const subjects = [...new Set(state.questions.map((q) => q.subject).filter(Boolean))].sort();
      bmSubjSel.innerHTML = '<option value="all">All Subjects</option>' +
        subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    }
    if (bmTopicSel) {
      bmTopicSel.innerHTML = '<option value="all">All Topics</option>' +
        state.topics.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.title)}</option>`).join('');
    }
  }

  function isBookmarked(questionId) {
    return state.bookmarks.some((b) => b.question_id === questionId);
  }

  async function toggleBookmark(questionId) {
    if (state.sqliteMode) {
      const res = await sqliteFetch('/api/student/bookmarks/toggle', {
        method: 'POST',
        body: JSON.stringify({ question_id: questionId })
      });
      if (res.ok) {
        if (res.data.saved && res.data.bookmark) {
          state.bookmarks.unshift(res.data.bookmark);
        } else {
          state.bookmarks = state.bookmarks.filter((b) => b.question_id !== questionId);
        }
        renderStats();
        renderRecommendedPractice();
        renderPracticeList();
        renderBookmarksSection();
      }
      return;
    }
    if (!state.supabase || !state.user) return;
    const existing = state.bookmarks.find((b) => b.question_id === questionId);
    if (existing) {
      const { error } = await state.supabase
        .from('bookmarks')
        .delete()
        .eq('id', existing.id)
        .eq('student_id', state.user.id);
      if (!error) {
        state.bookmarks = state.bookmarks.filter((b) => b.id !== existing.id);
      }
    } else {
      const { data, error } = await state.supabase
        .from('bookmarks')
        .insert({ student_id: state.user.id, question_id: questionId })
        .select()
        .single();
      if (!error && data) {
        state.bookmarks.unshift(data);
      }
    }
    renderStats();
    renderRecommendedPractice();
    renderPracticeList();
    renderBookmarksSection();
  }

  async function submitMcqAnswer(question, selectedIndex, cardEl) {
    if (!state.sqliteMode && (!state.supabase || !state.user)) return;
    const buttons = cardEl.querySelectorAll('.stu-opt-btn');
    buttons.forEach((b) => { b.disabled = true; });

    let isCorrect = false;
    let correctIndex = question.correct_index;
    let explanation = question.explanation;

    if (state.sqliteMode) {
      const res = await sqliteFetch('/api/student/attempts', {
        method: 'POST',
        body: JSON.stringify({ question_id: question.id, selected_answer: selectedIndex })
      });
      if (res.ok) {
        isCorrect = Boolean(res.data.is_correct);
        correctIndex = res.data.correct_index;
        explanation = res.data.explanation;
      } else {
        isCorrect = selectedIndex === Number(question.correct_index);
      }
    } else {
      // Prefer server-side RPC if available
      const { data: rpcData, error: rpcErr } = await state.supabase.rpc('verify_and_record_attempt', {
        p_question_id: question.id,
        p_selected_answer: selectedIndex
      });

      if (!rpcErr && rpcData) {
        isCorrect = Boolean(rpcData.is_correct);
        correctIndex = rpcData.correct_index;
        explanation = rpcData.explanation;
      } else {
        isCorrect = selectedIndex === Number(question.correct_index);
        await state.supabase.from('practice_attempts').insert({
          student_id: state.user.id,
          question_id: question.id,
          selected_answer: selectedIndex,
          is_correct: isCorrect
        });
      }
    }

    state.attempts.unshift({
      id: 'att-' + Date.now(),
      question_id: question.id,
      selected_answer: selectedIndex,
      is_correct: isCorrect,
      created_at: new Date().toISOString()
    });

    buttons.forEach((btn, idx) => {
      if (idx === correctIndex) btn.classList.add('correct');
      else if (idx === selectedIndex && !isCorrect) btn.classList.add('wrong');
    });

    const expEl = cardEl.querySelector('.stu-explanation');
    if (expEl) {
      expEl.style.display = 'block';
      expEl.innerHTML = `<strong>${isCorrect ? 'Correct!' : 'Incorrect.'}</strong> ${escapeHtml(explanation)}`;
    }

    renderStats();
    renderHistorySections();
  }

  function buildMcqCard(q, idx) {
    const card = document.createElement('div');
    card.className = 'student-mcq-card';
    const saved = isBookmarked(q.id);
    const keys = ['A', 'B', 'C', 'D'];

    card.innerHTML = `
      <div class="student-mcq-meta">
        <div class="student-mcq-badges">
          <span class="stu-badge subj">${escapeHtml(q.subject)}</span>
          <span class="stu-badge diff">${escapeHtml(q.difficulty || 'Medium')}</span>
        </div>
        <button type="button" class="stu-bookmark-btn ${saved ? 'saved' : ''}" aria-label="Bookmark question">
          <i class="${saved ? 'fas' : 'far'} fa-bookmark"></i>
          <span>${saved ? 'Saved' : 'Bookmark'}</span>
        </button>
      </div>
      <div class="student-mcq-q">Q${idx + 1}. ${escapeHtml(q.question)}</div>
      <div class="student-mcq-options">
        ${(q.options || []).map((opt, oIdx) => `
          <button type="button" class="stu-opt-btn" data-opt-idx="${oIdx}">
            <span class="stu-opt-key">${keys[oIdx] || oIdx + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>
      <div class="stu-explanation" style="display:none;"></div>
    `;

    card.querySelector('.stu-bookmark-btn').addEventListener('click', () => toggleBookmark(q.id));
    card.querySelectorAll('.stu-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const selectedIdx = Number(btn.getAttribute('data-opt-idx'));
        submitMcqAnswer(q, selectedIdx, card);
      });
    });

    return card;
  }

  function renderRecommendedPractice() {
    const container = document.getElementById('recommendedMcqContainer');
    if (!container) return;
    container.innerHTML = '';
    const slice = state.questions.slice(0, 3);
    if (slice.length === 0) {
      container.innerHTML = '<div class="student-empty-state"><i class="fas fa-circle-question"></i><p>No published MCQs available yet. Check back soon!</p></div>';
      return;
    }
    slice.forEach((q, idx) => container.appendChild(buildMcqCard(q, idx)));
  }

  function renderPracticeList() {
    const container = document.getElementById('practiceMcqList');
    if (!container) return;
    const subj = document.getElementById('practiceSubjectSelect')?.value || 'all';
    const topic = document.getElementById('practiceTopicSelect')?.value || 'all';
    const diff = document.getElementById('practiceDifficultySelect')?.value || 'all';

    const filtered = state.questions.filter((q) => {
      if (subj !== 'all' && q.subject !== subj) return false;
      if (topic !== 'all' && q.topic_id !== topic) return false;
      if (diff !== 'all' && q.difficulty !== diff) return false;
      return true;
    });

    container.innerHTML = '';
    if (filtered.length === 0) {
      container.innerHTML = '<div class="student-empty-state"><i class="fas fa-filter"></i><p>No MCQs matched this subject/topic/difficulty filter yet. Try selecting "All" or another subject.</p></div>';
      return;
    }
    filtered.forEach((q, idx) => container.appendChild(buildMcqCard(q, idx)));
  }

  function renderBookmarksSection() {
    const container = document.getElementById('savedMcqsContainer');
    if (!container) return;
    const subjFilter = document.getElementById('bookmarkSubjectFilter')?.value || 'all';
    const topicFilter = document.getElementById('bookmarkTopicFilter')?.value || 'all';

    const savedQuestions = state.bookmarks
      .map((b) => state.questions.find((q) => q.id === b.question_id))
      .filter(Boolean)
      .filter((q) => (subjFilter === 'all' || q.subject === subjFilter) && (topicFilter === 'all' || q.topic_id === topicFilter));

    container.innerHTML = '';
    if (savedQuestions.length === 0) {
      container.innerHTML = `
        <div class="student-empty-state">
          <i class="far fa-bookmark"></i>
          <h3 style="color:#0f2744; margin-bottom:6px;">No Saved MCQs Yet</h3>
          <p style="font-size:0.9rem; margin-bottom:14px;">Click the Bookmark button on any MCQ during practice to save it here for quick revision.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.StudentPortal.switchDashTab('practice')">Start Practising MCQs</button>
        </div>`;
      return;
    }
    savedQuestions.forEach((q, idx) => container.appendChild(buildMcqCard(q, idx)));
  }

  function renderHistorySections() {
    const preview = document.getElementById('recentHistoryPreview');
    const full = document.getElementById('fullHistoryContainer');
    const items = [];

    state.challengeHistory.forEach((c) => {
      items.push({
        type: 'challenge',
        title: `Daily Speed Challenge (${c.score}/${c.total_questions})`,
        meta: `${c.time_taken}s • ${new Date(c.created_at).toLocaleDateString()}`,
        ok: true,
        date: c.created_at
      });
    });

    state.attempts.slice(0, 25).forEach((a) => {
      const q = state.questions.find((qq) => qq.id === a.question_id);
      items.push({
        type: 'mcq',
        title: q ? q.question.slice(0, 75) + (q.question.length > 75 ? '...' : '') : `Question ${a.question_id}`,
        meta: `${q ? q.subject : 'MCQ'} • ${new Date(a.created_at).toLocaleDateString()}`,
        ok: a.is_correct,
        date: a.created_at
      });
    });

    items.sort((a, b) => new Date(b.date) - new Date(a.date));

    const renderList = (el, list) => {
      if (!el) return;
      if (list.length === 0) {
        el.innerHTML = '<div class="student-empty-state"><i class="fas fa-clock"></i><p>No practice attempts recorded yet.</p></div>';
        return;
      }
      el.innerHTML = list.map((it) => `
        <div class="student-history-item">
          <div>
            <div style="font-weight:700; font-size:0.9rem; color:#0f2744;">${escapeHtml(it.title)}</div>
            <div style="font-size:0.78rem; color:#64748b;">${escapeHtml(it.meta)}</div>
          </div>
          <span class="stu-badge ${it.ok ? 'subj' : 'diff'}" style="${it.ok ? 'background:#ecfdf5;color:#059669;' : 'background:#fef2f2;color:#dc2626;'}">
            ${it.type === 'challenge' ? 'Completed' : (it.ok ? 'Correct' : 'Incorrect')}
          </span>
        </div>
      `).join('');
    };

    renderList(preview, items.slice(0, 5));
    renderList(full, items);
  }

  // --- 6. Daily Speed Challenge (1-Minute Rapid Sprint) ---
  function renderChallengeStage() {
    const body = document.getElementById('challengeStageBody');
    const timerEl = document.getElementById('challengeTimerDisplay');
    const titleEl = document.getElementById('challengeTitleText');
    if (!body) return;

    if (!state.challenge) {
      body.innerHTML = `
        <div class="student-empty-state">
          <i class="fas fa-bolt"></i>
          <h3 style="color:#0f2744; margin-bottom:6px;">No Daily Challenge Scheduled Today</h3>
          <p>Practise subject-wise MCQs while our educators prepare the next 1-Minute Rapid Sprint.</p>
        </div>`;
      return;
    }

    if (titleEl && state.challenge.title) {
      titleEl.textContent = state.challenge.title;
    }

    if (state.challengeResult) {
      if (timerEl) timerEl.textContent = 'Done';
      body.innerHTML = `
        <div style="text-align:center; padding:24px 12px;">
          <div style="width:60px; height:60px; border-radius:50%; background:#ecfdf5; color:#059669; display:inline-flex; align-items:center; justify-content:center; font-size:1.6rem; margin-bottom:12px;">
            <i class="fas fa-trophy"></i>
          </div>
          <h3 style="color:#0f2744; font-size:1.35rem; margin-bottom:6px;">Today's Challenge Completed!</h3>
          <p style="color:#475569; margin-bottom:16px;">You scored <strong>${state.challengeResult.score} / ${state.challengeResult.total_questions}</strong> in <strong>${state.challengeResult.time_taken} seconds</strong>.</p>
          <span class="stu-badge subj">Duplicate submissions for today's challenge are locked</span>
        </div>`;
      return;
    }

    if (!state.sprint.active) {
      if (timerEl) timerEl.textContent = '60s';
      const qIds = Array.isArray(state.challenge.question_ids) ? state.challenge.question_ids : [];
      const challengeQuestions = qIds.map((id) => state.questions.find((q) => q.id === id)).filter(Boolean);
      const effectiveQuestions = challengeQuestions.length > 0 ? challengeQuestions : state.questions.slice(0, 5);

      body.innerHTML = `
        <div style="text-align:center; padding:20px;">
          <h3 style="color:#0f2744; margin-bottom:8px;">Ready for Today's 1-Minute Rapid Sprint?</h3>
          <p style="color:#64748b; margin-bottom:20px;">${effectiveQuestions.length} MCQs • 60 Seconds • Instant explanations &amp; cloud leaderboard sync.</p>
          <button type="button" class="btn btn-gold btn-lg" id="startDailyChallengeBtn">
            <i class="fas fa-play"></i> Start Challenge
          </button>
        </div>`;

      document.getElementById('startDailyChallengeBtn')?.addEventListener('click', () => {
        startSprint(effectiveQuestions);
      });
      return;
    }

    // Active sprint question view
    const q = state.sprint.questions[state.sprint.index];
    if (!q) {
      finishSprint();
      return;
    }
    const keys = ['A', 'B', 'C', 'D'];
    body.innerHTML = `
      <div class="student-mcq-meta">
        <span class="stu-badge subj">Question ${state.sprint.index + 1} of ${state.sprint.questions.length}</span>
        <span class="stu-badge diff">${escapeHtml(q.subject)}</span>
      </div>
      <div class="student-mcq-q">${escapeHtml(q.question)}</div>
      <div class="student-mcq-options">
        ${(q.options || []).map((opt, idx) => `
          <button type="button" class="stu-opt-btn" data-sprint-opt="${idx}">
            <span class="stu-opt-key">${keys[idx] || idx + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>`;

    body.querySelectorAll('[data-sprint-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.getAttribute('data-sprint-opt'));
        const isCorrect = chosen === Number(q.correct_index);
        state.sprint.answers.push({ question: q, chosen, isCorrect });
        state.sprint.index++;
        if (state.sprint.index >= state.sprint.questions.length) {
          finishSprint();
        } else {
          renderChallengeStage();
        }
      });
    });
  }

  function startSprint(questions) {
    state.sprint = {
      active: true,
      timerId: null,
      secondsLeft: 60,
      index: 0,
      questions,
      answers: []
    };
    const timerEl = document.getElementById('challengeTimerDisplay');
    if (timerEl) timerEl.textContent = '60s';
    state.sprint.timerId = setInterval(() => {
      state.sprint.secondsLeft--;
      if (timerEl) timerEl.textContent = `${Math.max(0, state.sprint.secondsLeft)}s`;
      if (state.sprint.secondsLeft <= 0) {
        finishSprint();
      }
    }, 1000);
    renderChallengeStage();
  }

  async function finishSprint() {
    if (!state.sprint.active) return;
    state.sprint.active = false;
    if (state.sprint.timerId) {
      clearInterval(state.sprint.timerId);
      state.sprint.timerId = null;
    }

    const total = state.sprint.questions.length;
    const score = state.sprint.answers.filter((a) => a.isCorrect).length;
    const timeTaken = Math.min(60, Math.max(1, 60 - state.sprint.secondsLeft));

    // Persist challenge_result (unique constraint prevents duplicate submission)
    if (state.sqliteMode && state.user && state.challenge) {
      const res = await sqliteFetch('/api/student/challenge/submit', {
        method: 'POST',
        body: JSON.stringify({
          challenge_id: state.challenge.id,
          score,
          total_questions: total,
          time_taken: timeTaken,
          answers: state.sprint.answers.map((a) => ({
            question_id: a.question.id,
            selected_answer: a.chosen,
            is_correct: a.isCorrect
          }))
        })
      });
      if (res.ok && res.data.result) {
        state.challengeResult = res.data.result;
        state.challengeHistory.unshift(res.data.result);
        state.sprint.answers.forEach((a) => state.attempts.unshift({
          question_id: a.question.id,
          selected_answer: a.chosen,
          is_correct: a.isCorrect,
          created_at: new Date().toISOString()
        }));
      }
    } else if (state.supabase && state.user && state.challenge) {
      const { data } = await state.supabase
        .from('challenge_results')
        .insert({
          student_id: state.user.id,
          challenge_id: state.challenge.id,
          score,
          total_questions: total,
          time_taken: timeTaken
        })
        .select()
        .single();
      if (data) {
        state.challengeResult = data;
        state.challengeHistory.unshift(data);
      }

      // Also record individual practice_attempts
      const attemptRows = state.sprint.answers.map((a) => ({
        student_id: state.user.id,
        question_id: a.question.id,
        selected_answer: a.chosen,
        is_correct: a.isCorrect
      }));
      if (attemptRows.length > 0) {
        await state.supabase.from('practice_attempts').insert(attemptRows);
        attemptRows.forEach((r) => state.attempts.unshift({ ...r, created_at: new Date().toISOString() }));
      }
    }

    renderStats();
    renderHistorySections();

    const body = document.getElementById('challengeStageBody');
    if (body) {
      body.innerHTML = `
        <div style="margin-bottom:20px; text-align:center;">
          <h3 style="color:#0f2744; font-size:1.4rem;">Sprint Completed! Score: ${score} / ${total}</h3>
          <p style="color:#64748b;">Time Taken: ${timeTaken} seconds</p>
        </div>
        ${state.sprint.answers.map((a, idx) => `
          <div class="stu-explanation" style="margin-bottom:12px; border-left-color:${a.isCorrect ? '#10b981' : '#ef4444'}; background:${a.isCorrect ? '#ecfdf5' : '#fef2f2'}; color:#0f172a;">
            <strong>Q${idx + 1}. ${escapeHtml(a.question.question)}</strong><br/>
            <span>${a.isCorrect ? '✓ Correct' : '✗ Incorrect'} • ${escapeHtml(a.question.explanation)}</span>
          </div>
        `).join('')}`;
    }
  }

  // --- 7. Boot & Event Listeners ---
  document.addEventListener('DOMContentLoaded', async () => {
    initMobileDrawer();
    initPasswordToggles();
    initAuthTabs();
    initDashTabs();
    initAuthForms();

    document.getElementById('practiceSubjectSelect')?.addEventListener('change', populateTopicFilters);
    document.getElementById('applyPracticeFilterBtn')?.addEventListener('click', renderPracticeList);
    document.getElementById('bookmarkSubjectFilter')?.addEventListener('change', renderBookmarksSection);
    document.getElementById('bookmarkTopicFilter')?.addEventListener('change', renderBookmarksSection);

    document.getElementById('saveTargetExamBtn')?.addEventListener('click', async () => {
      const newExam = document.getElementById('profileTargetExamSelect')?.value;
      if (!state.user || !newExam) return;
      if (state.sqliteMode) {
        const res = await sqliteFetch('/api/student/profile', {
          method: 'POST',
          body: JSON.stringify({ target_exam: newExam })
        });
        if (res.ok) {
          state.profile.target_exam = newExam;
          document.getElementById('heroTargetExamPill').innerHTML = `<i class="fas fa-bullseye"></i> Target: ${escapeHtml(newExam)}`;
          showAlert('portalGlobalAlert', 'success', 'Target Government Exam updated to ' + newExam + '.');
        }
        return;
      }
      if (!state.supabase) return;
      const { error } = await state.supabase
        .from('student_profiles')
        .update({ target_exam: newExam })
        .eq('id', state.user.id);
      if (!error) {
        state.profile.target_exam = newExam;
        document.getElementById('heroTargetExamPill').innerHTML = `<i class="fas fa-bullseye"></i> Target: ${escapeHtml(newExam)}`;
        showAlert('portalGlobalAlert', 'success', 'Target Government Exam updated to ' + newExam + '.');
      }
    });

    state.sqliteMode = await checkSqliteBackend();
    if (state.sqliteMode) {
      const token = localStorage.getItem('GK_SQLITE_STUDENT_TOKEN') || sessionStorage.getItem('GK_SQLITE_STUDENT_TOKEN');
      if (token) {
        const res = await sqliteFetch('/api/student/dashboard');
        if (res.ok && res.data.user) {
          await onAuthenticated(res.data.user);
        }
      }
      return;
    }

    state.supabase = await initSupabase(true);
    if (!state.supabase) {
      showAlert('portalGlobalAlert', 'warning', 'Supabase configuration not detected yet. Add SUPABASE_URL and SUPABASE_ANON_KEY in .env (or GitHub Actions secrets) to enable live student accounts.');
      return;
    }

    const { data: { session } } = await state.supabase.auth.getSession();
    if (session?.user) {
      await onAuthenticated(session.user);
    }
  });

  window.StudentPortal = {
    switchDashTab,
    jumpToSubject(subjectName) {
      switchDashTab('practice');
      const sel = document.getElementById('practiceSubjectSelect');
      if (sel) {
        sel.value = subjectName;
        populateTopicFilters();
        renderPracticeList();
      }
    }
  };
})();
