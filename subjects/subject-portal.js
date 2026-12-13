/**
 * GKTEST ACADEMY — DYNAMIC SUBJECT PORTAL CONTROLLER
 * Connects public subject pages to published CMS chapters, study notes,
 * MCQs, Practice Sets, PYQs, and downloadable PDFs (Supabase + localStorage fallback).
 */
(function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function loadPublicSupabaseClient() {
    let url = '';
    let key = '';
    if (window.__ENV && window.__ENV.SUPABASE_URL && window.__ENV.SUPABASE_ANON_KEY) {
      url = window.__ENV.SUPABASE_URL.trim();
      key = window.__ENV.SUPABASE_ANON_KEY.trim();
    } else {
      try {
        const res = await fetch('/api/config', { cache: 'no-store' });
        if (res.ok) {
          const d = await res.json();
          url = (d.SUPABASE_URL || '').trim();
          key = (d.SUPABASE_ANON_KEY || '').trim();
        }
      } catch (_) {}
    }

    if (!url || !key || url.includes('your-project-id') || key.includes('your-')) {
      return null;
    }
    if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
      return null;
    }
    return window.supabase.createClient(url, key);
  }

  function readLocalPublished(storageKey, subjectName) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter((it) => it.status === 'published' && (!subjectName || it.subject === subjectName));
    } catch (_) {
      return [];
    }
  }

  window.initSubjectPortal = async function (config) {
    const subjectName = config.subjectName;
    const state = {
      chapters: [...(config.chapters || [])],
      questions: [...(config.questions || [])],
      pdfs: [...(config.pdfs || [])],
      exams: [...(config.exams || [])],
      activeTab: 'notes',
      search: '',
      selectedChapter: 'all',
      selectedQType: 'all'
    };

    // 1. Merge localStorage AdminStore published items (for immediate preview)
    const localTopics = readLocalPublished('GK_ADMIN_DATA_TOPICS_V1', subjectName);
    localTopics.forEach((t) => {
      if (!state.chapters.some((c) => c.title === t.title)) {
        state.chapters.push({
          id: t.id,
          number: state.chapters.length + 1,
          title: t.title,
          notes: t.description || '',
          topics: [t.title]
        });
      }
    });

    const localQuestions = readLocalPublished('GK_ADMIN_DATA_QUESTIONS_V1', subjectName);
    localQuestions.forEach((q) => {
      if (!state.questions.some((sq) => sq.id === q.id || sq.question === q.question)) {
        state.questions.push({
          id: q.id,
          chapter: q.chapter || 'General',
          question: q.question,
          options: q.options || [],
          correctIndex: q.correctIndex ?? 0,
          explanation: q.explanation || '',
          difficulty: q.difficulty || 'Medium',
          type: q.questionType || 'MCQ',
          exam: q.examTag || 'All Exams'
        });
      }
    });

    const localMaterials = readLocalPublished('GK_ADMIN_DATA_MATERIALS_V1', subjectName);
    localMaterials.forEach((m) => {
      if (!state.pdfs.some((p) => p.id === m.id || p.title === m.title)) {
        state.pdfs.push({
          id: m.id,
          title: m.title,
          fileType: m.fileType || 'PDF Document',
          fileSize: m.fileSize || '2.0 MB',
          pages: m.pages || '20 Pages',
          url: m.downloadUrl || '#',
          description: m.description || ''
        });
      }
    });

    // 2. Wire Filters & Tabs and render immediately (instant UX)
    const searchInput = document.getElementById('subjSearchInput');
    const chapterSelect = document.getElementById('subjChapterFilter');
    const typeSelect = document.getElementById('subjTypeFilter');
    const tabs = document.querySelectorAll('[data-subj-tab]');

    function populateChapterDropdown() {
      if (!chapterSelect) return;
      const cur = chapterSelect.value || 'all';
      chapterSelect.innerHTML = '<option value="all">All Chapters &amp; Topics</option>' +
        state.chapters.map((c) => `<option value="${esc(c.title)}">${esc(c.title)}</option>`).join('');
      chapterSelect.value = cur;
    }
    populateChapterDropdown();

    if (chapterSelect) {
      chapterSelect.addEventListener('change', (e) => {
        state.selectedChapter = e.target.value;
        renderActivePanel();
      });
    }

    if (typeSelect) {
      typeSelect.addEventListener('change', (e) => {
        state.selectedQType = e.target.value;
        renderActivePanel();
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.search = e.target.value.trim().toLowerCase();
        renderActivePanel();
      });
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-subj-tab');
        tabs.forEach((b) => b.classList.toggle('active', b === btn));
        renderActivePanel();
      });
    });

    renderActivePanel();

    // 3. Fetch additional published items from SQLite (if running server.py) or Supabase
    let loadedFromSqlite = false;
    try {
      const hRes = await fetch('/api/sqlite/health', { cache: 'no-store' });
      if (hRes.ok) {
        const h = await hRes.json();
        if (h && h.ok) {
          loadedFromSqlite = true;
          const sRes = await fetch('/api/public/subject?name=' + encodeURIComponent(subjectName), { cache: 'no-store' });
          if (sRes.ok) {
            const d = await sRes.json();
            (d.chapters || []).forEach((c) => {
              if (!state.chapters.some((sc) => sc.title === c.title)) {
                state.chapters.push({ id: c.id, number: c.chapter_number || state.chapters.length + 1, title: c.title, notes: c.description || '', topics: [] });
              }
            });
            (d.topics || []).forEach((t) => {
              if (!state.chapters.some((sc) => sc.title === t.title)) {
                state.chapters.push({ id: t.id, number: state.chapters.length + 1, title: t.title, notes: t.notes_content || t.description || '', topics: [t.title] });
              }
            });
            (d.questions || []).forEach((q) => {
              if (!state.questions.some((sq) => sq.id === q.id || sq.question === q.question)) {
                state.questions.push({ id: q.id, chapter: q.chapter || 'General', question: q.question, options: Array.isArray(q.options) ? q.options : [], correctIndex: q.correct_index ?? 0, explanation: q.explanation || '', difficulty: q.difficulty || 'Medium', type: q.question_type || 'MCQ', exam: q.exam_tag || 'All Exams' });
              }
            });
            (d.study_materials || []).forEach((m) => {
              if (!state.pdfs.some((p) => p.id === m.id || p.title === m.title)) {
                state.pdfs.push({ id: m.id, title: m.title, fileType: m.file_type || 'PDF Document', fileSize: m.file_size || '2.0 MB', pages: m.pages || '20 Pages', url: m.download_url || '#', description: m.description || '' });
              }
            });
            populateChapterDropdown();
            renderActivePanel();
          }
        }
      }
    } catch (_) {}

    const client = loadedFromSqlite ? null : await loadPublicSupabaseClient();
    if (client) {
      const [chapRes, topRes, qRes, matRes] = await Promise.all([
        client.from('chapters').select('*').eq('subject', subjectName).eq('status', 'published').order('chapter_number'),
        client.from('topics').select('*').eq('subject', subjectName).eq('status', 'published').order('created_at', { ascending: false }),
        client.from('questions').select('*').eq('subject', subjectName).eq('status', 'published').order('created_at', { ascending: false }),
        client.from('study_materials').select('*').eq('subject', subjectName).eq('status', 'published').order('created_at', { ascending: false })
      ]);

      (chapRes.data || []).forEach((c) => {
        if (!state.chapters.some((sc) => sc.title === c.title)) {
          state.chapters.push({
            id: c.id,
            number: c.chapter_number || state.chapters.length + 1,
            title: c.title,
            notes: c.description || '',
            topics: []
          });
        }
      });

      (topRes.data || []).forEach((t) => {
        if (!state.chapters.some((sc) => sc.title === t.title)) {
          state.chapters.push({
            id: t.id,
            number: state.chapters.length + 1,
            title: t.title,
            notes: t.notes_content || t.description || '',
            topics: [t.title]
          });
        }
      });

      (qRes.data || []).forEach((q) => {
        if (!state.questions.some((sq) => sq.id === q.id || sq.question === q.question)) {
          state.questions.push({
            id: q.id,
            chapter: q.chapter || 'General',
            question: q.question,
            options: Array.isArray(q.options) ? q.options : [],
            correctIndex: q.correct_index ?? 0,
            explanation: q.explanation || '',
            difficulty: q.difficulty || 'Medium',
            type: q.question_type || 'MCQ',
            exam: q.exam_tag || 'All Exams'
          });
        }
      });

      (matRes.data || []).forEach((m) => {
        if (!state.pdfs.some((p) => p.id === m.id || p.title === m.title)) {
          state.pdfs.push({
            id: m.id,
            title: m.title,
            fileType: m.file_type || 'PDF Document',
            fileSize: m.file_size || '2.0 MB',
            pages: m.pages || '20 Pages',
            url: m.download_url || '#',
            description: m.description || ''
          });
        }
      });

      populateChapterDropdown();
      renderActivePanel();
    }

    function matchesSearch(text) {
      if (!state.search) return true;
      return String(text || '').toLowerCase().includes(state.search);
    }

    function renderNotesPanel(container) {
      const filtered = state.chapters.filter((c) => {
        if (state.selectedChapter !== 'all' && c.title !== state.selectedChapter) return false;
        const blob = c.title + ' ' + c.notes + ' ' + (c.topics || []).join(' ');
        return matchesSearch(blob);
      });

      if (filtered.length === 0) {
        container.innerHTML = '<div class="subj-mcq-card"><p style="color:#64748b; text-align:center;">No chapters or study notes matched your filter.</p></div>';
        return;
      }

      container.innerHTML = filtered.map((c, idx) => `
        <div class="chapter-accordion-card">
          <button type="button" class="chapter-accordion-head" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'">
            <span class="chapter-num-pill">Chapter ${c.number || idx + 1}</span>
            <span class="chapter-head-title">${esc(c.title)}</span>
            <i class="fas fa-chevron-down" style="color:#64748b;"></i>
          </button>
          <div class="chapter-accordion-body">
            <div class="chapter-notes-box">${esc(c.notes)}</div>
            <div class="chapter-topics-pills">
              ${(c.topics || []).map((t) => `<span class="chapter-topic-chip"><i class="fas fa-check-circle"></i> ${esc(t)}</span>`).join('')}
            </div>
          </div>
        </div>
      `).join('');
    }

    function renderQuestionsPanel(container) {
      const filtered = state.questions.filter((q) => {
        if (state.selectedChapter !== 'all' && q.chapter !== state.selectedChapter) return false;
        if (state.selectedQType !== 'all' && q.type !== state.selectedQType) return false;
        if (state.activeTab === 'pyqs' && q.type !== 'Previous Year Question') return false;
        if (state.activeTab === 'practice' && !['Practice Set', 'Mock Test'].includes(q.type)) return false;
        return matchesSearch(q.question + ' ' + q.chapter + ' ' + q.explanation);
      });

      if (filtered.length === 0) {
        container.innerHTML = '<div class="subj-mcq-card"><p style="color:#64748b; text-align:center;">No questions matched this filter. Try selecting "All" or another chapter.</p></div>';
        return;
      }

      container.innerHTML = '';
      const keys = ['A', 'B', 'C', 'D'];
      filtered.forEach((q, idx) => {
        const card = document.createElement('div');
        card.className = 'subj-mcq-card';
        card.innerHTML = `
          <div class="subj-mcq-top">
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <span class="subj-mcq-pill">${esc(q.chapter || subjectName)}</span>
              <span class="subj-mcq-pill ${q.type === 'Previous Year Question' ? 'pyq' : ''}">${esc(q.type || 'MCQ')}</span>
              <span class="subj-mcq-pill">${esc(q.difficulty || 'Medium')}</span>
              ${q.exam ? `<span class="subj-mcq-pill">${esc(q.exam)}</span>` : ''}
            </div>
          </div>
          <div style="font-weight:700; font-size:1.02rem; color:#0f172a; line-height:1.5;">Q${idx + 1}. ${esc(q.question)}</div>
          <div class="subj-mcq-opts">
            ${(q.options || []).map((opt, oIdx) => `
              <button type="button" class="subj-opt-btn" data-o="${oIdx}">
                <span class="subj-opt-key">${keys[oIdx] || oIdx + 1}</span>
                <span>${esc(opt)}</span>
              </button>
            `).join('')}
          </div>
          <div class="subj-exp-box" style="display:none;"></div>
        `;
        const opts = card.querySelectorAll('.subj-opt-btn');
        const expBox = card.querySelector('.subj-exp-box');
        opts.forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = Number(btn.getAttribute('data-o'));
            const ok = chosen === Number(q.correctIndex);
            opts.forEach((b, i) => {
              b.disabled = true;
              if (i === Number(q.correctIndex)) b.classList.add('correct');
              else if (i === chosen && !ok) b.classList.add('wrong');
            });
            expBox.style.display = 'block';
            expBox.innerHTML = `<strong>${ok ? 'Correct!' : 'Incorrect.'}</strong> ${esc(q.explanation)}`;
          });
        });
        container.appendChild(card);
      });
    }

    function renderPdfsPanel(container) {
      const filtered = state.pdfs.filter((p) => matchesSearch(p.title + ' ' + p.description));
      if (filtered.length === 0) {
        container.innerHTML = '<div class="subj-mcq-card"><p style="color:#64748b; text-align:center;">No downloadable PDFs matched your search.</p></div>';
        return;
      }
      container.innerHTML = `<div class="subj-pdfs-grid">${filtered.map((p) => `
        <div class="subj-pdf-card">
          <div>
            <span class="subj-mcq-pill" style="margin-bottom:8px; display:inline-block;">${esc(p.fileType || 'PDF Document')}</span>
            <h3 style="font-size:1.02rem; color:#0f2744; margin-bottom:6px;">${esc(p.title)}</h3>
            <p style="font-size:0.86rem; color:#64748b; line-height:1.5;">${esc(p.description)}</p>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; border-top:1px solid #f1f5f9; padding-top:10px;">
            <span style="font-size:0.78rem; color:#64748b;">${esc(p.pages || '')} • ${esc(p.fileSize || '')}</span>
            <a href="${esc(p.url || '#')}" ${p.url && p.url !== '#' ? 'target="_blank" rel="noopener" download' : ''} class="btn btn-primary btn-sm" ${(!p.url || p.url === '#') ? 'onclick="event.preventDefault(); alert(\'Upload or link the PDF file in Admin Dashboard → Study Materials to enable direct download.\')"' : ''}>
              <i class="fas fa-download"></i> Download PDF
            </a>
          </div>
        </div>
      `).join('')}</div>`;
    }

    function renderExamsPanel(container) {
      container.innerHTML = `<div class="subj-exams-grid">${state.exams.map((ex) => `
        <div class="subj-exam-card">
          <div>
            <span class="subj-mcq-pill" style="margin-bottom:8px; display:inline-block;">${esc(ex.tag)}</span>
            <h3 style="font-size:1.05rem; color:#0f2744; margin-bottom:6px;">${esc(ex.exam)}</h3>
            <p style="font-size:0.86rem; color:#475569; line-height:1.55;">${esc(ex.focus)}</p>
          </div>
          <a href="../government-exams.html" class="btn btn-outline-exam btn-sm"><i class="fas fa-arrow-right"></i> View Exam Guide</a>
        </div>
      `).join('')}</div>`;
    }

    function renderActivePanel() {
      const stage = document.getElementById('subjDynamicStage');
      if (!stage) return;
      if (state.activeTab === 'notes') renderNotesPanel(stage);
      else if (state.activeTab === 'mcqs' || state.activeTab === 'pyqs' || state.activeTab === 'practice') renderQuestionsPanel(stage);
      else if (state.activeTab === 'pdfs') renderPdfsPanel(stage);
      else if (state.activeTab === 'exams') renderExamsPanel(stage);
    }
  };
})();
