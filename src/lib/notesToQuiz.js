/**
 * Notes to Quiz Converter for GKTest Academy
 * Extracts text from uploaded PDF / TXT / MD study notes in the browser
 * and generates structured MCQs with answers and explanations.
 */

export const SAMPLE_STUDY_NOTES = `Indian Constitution & Polity Revision Notes:
1. Dr. B. R. Ambedkar is known as the Father of the Indian Constitution and served as Chairman of the Drafting Committee.
2. The Constitution of India was adopted by the Constituent Assembly on 26 November 1949 and came into force on 26 January 1950.
3. Dr. Rajendra Prasad was elected as the permanent President of the Constituent Assembly on 11 December 1946.
4. Fundamental Rights are enshrined in Part III (Articles 12 to 35) of the Indian Constitution and were inspired by the USA Constitution.
5. Article 32 grants the Right to Constitutional Remedies, which Dr. Ambedkar called the Heart and Soul of the Constitution.
6. The Directive Principles of State Policy (DPSP) in Part IV (Articles 36 to 51) were borrowed from the Constitution of Ireland.
7. The 42nd Constitutional Amendment Act of 1976 added the words Socialist, Secular, and Integrity to the Preamble.
8. Fundamental Duties (Article 51A) were added by the 42nd Amendment on the recommendation of the Swaran Singh Committee.
9. Article 21 guarantees Protection of Life and Personal Liberty, and the 86th Amendment Act (2002) added Right to Education under Article 21A.
10. The Finance Commission is constituted every five years by the President of India under Article 280 of the Constitution.`;

/**
 * Extracts text cleanly from a PDF, TXT, or Markdown file directly in browser memory.
 */
export async function extractTextFromUploadedFile(file) {
  if (!file) throw new Error('Please choose a PDF or text study notes file.');
  const name = String(file.name || 'notes');
  const lowerName = name.toLowerCase();

  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md') || file.type?.startsWith('text/')) {
    const text = (await file.text()).replace(/\r\n?/g, '\n').trim();
    const words = text ? text.split(/\s+/).length : 0;
    return {
      fileName: name,
      pageCount: 1,
      wordCount: words,
      text,
    };
  }

  if (!lowerName.endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error('Unsupported file type. Please upload a PDF (.pdf), Text (.txt), or Markdown (.md) notes file.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdfjs = await import(/* webpackIgnore: true */ '/pdfjs/pdf.min.mjs');
  if (pdfjs?.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
  }

  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const maxPages = Math.min(pdf.numPages || 1, 60);
  const pageTexts = [];

  for (let p = 1; p <= maxPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const line = (content.items || [])
      .map((item) => (typeof item.str === 'string' ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (line) pageTexts.push(line);
  }

  const combined = pageTexts.join('\n\n').trim();
  if (!combined || combined.length < 30) {
    throw new Error(
      'Could not extract selectable text from this PDF (it may be a scanned image PDF). Try a text-based PDF or paste your notes directly.'
    );
  }

  return {
    fileName: name,
    pageCount: pdf.numPages,
    wordCount: combined.split(/\s+/).length,
    text: combined,
  };
}

function splitSentences(text = '') {
  const protectedText = String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\b(Dr|Mr|Mrs|Ms|Prof|Sr|Jr|St|No|Art|Fig|Sec|Vol)\./g, '$1<DOT>')
    .replace(/\b([A-Z])\.\s+(?=[A-Z]\b|[A-Z]\.)/g, '$1<DOT> ');

  return protectedText
    .split(/(?<=[\.\!\?])\s+|\n+/)
    .map((s) =>
      s
        .replace(/<DOT>/g, '.')
        .replace(/^\s*(?:\d+[\.\)]\s*|[-•*]\s*)/, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((s) => s.length >= 28 && s.length <= 280 && !/:\s*$/.test(s));
}

function extractCandidatePool(sentences) {
  const years = new Set();
  const articles = new Set();
  const entities = new Set();

  for (const s of sentences) {
    const yMatches = s.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/g) || [];
    yMatches.forEach((y) => years.add(y));

    const artMatches = s.match(/\bArticle\s+\d+[A-Z]?\b/gi) || [];
    artMatches.forEach((a) => articles.add(a));

    const capMatches = s.match(/\b(?:Dr\.\s*)?[A-Z][a-zA-Z\.]{2,}(?:\s+[A-Z][a-zA-Z\.]{2,}){0,3}\b/g) || [];
    capMatches.forEach((c) => {
      if (!/^(The|This|That|These|Those|When|Where|Which|What|Who|Fundamental|Article|Part|Constitution)$/i.test(c)) {
        entities.add(c.trim());
      }
    });
  }
  return {
    years: [...years],
    articles: [...articles],
    entities: [...entities],
  };
}

function buildDistractors(answer, type, pool) {
  const ansLower = answer.toLowerCase();
  const out = [];

  if (type === 'year') {
    const yr = Number(answer);
    const sameDoc = pool.years.filter((y) => y !== answer);
    for (const y of sameDoc) {
      if (out.length < 3) out.push(y);
    }
    const offsets = [-4, 2, -10, 6, -2, 11];
    for (const off of offsets) {
      if (out.length >= 3) break;
      const cand = String(yr + off);
      if (cand !== answer && !out.includes(cand)) out.push(cand);
    }
  } else if (type === 'article') {
    const artMatch = answer.match(/\d+/);
    const artNum = artMatch ? Number(artMatch[0]) : 21;
    for (const a of pool.articles) {
      if (a.toLowerCase() !== ansLower && !out.some((x) => x.toLowerCase() === a.toLowerCase())) {
        out.push(a);
      }
      if (out.length >= 3) break;
    }
    const offsets = [4, -2, 8, 12, -5];
    for (const off of offsets) {
      if (out.length >= 3) break;
      const cand = `Article ${Math.max(1, artNum + off)}`;
      if (cand.toLowerCase() !== ansLower && !out.includes(cand)) out.push(cand);
    }
  } else {
    for (const ent of pool.entities) {
      if (
        ent.toLowerCase() !== ansLower &&
        !ansLower.includes(ent.toLowerCase()) &&
        !ent.toLowerCase().includes(ansLower) &&
        !out.some((x) => x.toLowerCase() === ent.toLowerCase())
      ) {
        out.push(ent);
      }
      if (out.length >= 3) break;
    }
    const fallbackTerms = ['None of these', 'Cannot be inferred from notes', 'Not stated in notes'];
    for (const fb of fallbackTerms) {
      if (out.length >= 3) break;
      if (!out.includes(fb)) out.push(fb);
    }
  }

  return out.slice(0, 3);
}

function deterministicShuffleOptions(answer, distractors, seed) {
  const targetIdx = seed % 4;
  const options = new Array(4);
  options[targetIdx] = answer;
  let d = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== targetIdx) {
      options[i] = distractors[d++] || `Option ${i + 1}`;
    }
  }
  return { options, correctIndex: targetIdx };
}

/**
 * Deterministic Smart Note Extractor (runs locally in browser with 0 AI key required).
 */
export function generateQuizFromNotesOffline(noteText = '', count = 10, subjectFocus = '') {
  const sentences = splitSentences(noteText);
  if (sentences.length === 0) {
    throw new Error('Not enough readable sentences found in the notes. Please upload text notes or paste at least 2-3 sentences.');
  }

  const pool = extractCandidatePool(sentences);
  const mcqs = [];
  const usedQuestions = new Set();

  for (let i = 0; i < sentences.length && mcqs.length < count; i++) {
    const sent = sentences[i];
    let qText = '';
    let answer = '';
    let ansType = 'entity';

    // Pattern 1: "... is known as / called X"
    const knownMatch = sent.match(
      /^(.{8,120}?)\s+(?:is|was|are)\s+(?:known\s+as|called|termed)\s+(?:the\s+)?([^,\.;]{3,70}?)(?=\s+(?:and|which|who|where)\b|[\.,;]|$)/i
    );
    if (knownMatch) {
      qText = `According to the notes, what is ${knownMatch[1].trim().replace(/^[Tt]he\s+/, 'the ')} known as?`;
      answer = knownMatch[2].trim();
    }

    // Pattern 2: "X was founded / adopted / elected / added / constituted ... (year/person)"
    if (!qText) {
      const yearMatch = sent.match(/^(.{12,140}?)\b(?:in|on)\s+(?:\d{1,2}\s+[A-Z][a-z]+\s+)?(1[0-9]{3}|20[0-2][0-9])\b/i);
      if (yearMatch) {
        qText = `In which year did the following happen according to the notes: "${yearMatch[1].replace(/\s+(?:in|on)\s*$/i, '').trim()}"?`;
        answer = yearMatch[2];
        ansType = 'year';
      }
    }

    // Pattern 3: Article match ("Under Article 280..." or "Article 32 grants...")
    if (!qText) {
      const artMatch = sent.match(/\b(Article\s+\d+[A-Z]?)\b/i);
      if (artMatch) {
        const masked = sent.replace(artMatch[0], '______');
        qText = `Fill in the blank based on your notes: "${masked}"`;
        answer = artMatch[0];
        ansType = 'article';
      }
    }

    // Pattern 4: Clear entity subject ("Dr. Ambedkar ...", "The Finance Commission ...")
    if (!qText) {
      const subjMatch = sent.match(/^((?:Dr\.\s*)?[A-Z][a-zA-Z\.]{2,}(?:\s+(?:of|and|[A-Z][a-zA-Z\.]{2,})){0,3})\s+(?:is|was|are|grants|guarantees|established|founded|introduced)\s+(.{10,150})/i);
      if (subjMatch) {
        qText = `Which of the following matches this note: "______ ${subjMatch[2].replace(/\.$/, '').trim()}"?`;
        answer = subjMatch[1].trim();
      }
    }

    // Pattern 5: Fallback meaningful capitalized key term blank
    if (!qText) {
      const keyEntity = pool.entities.find((e) => e.length >= 4 && sent.includes(e) && sent.indexOf(e) < sent.length - e.length);
      if (keyEntity) {
        qText = `Complete the revision point: "${sent.replace(keyEntity, '______')}"`;
        answer = keyEntity;
      }
    }

    if (!qText || !answer || usedQuestions.has(qText.toLowerCase())) continue;
    usedQuestions.add(qText.toLowerCase());

    const distractors = buildDistractors(answer, ansType, pool);
    const { options, correctIndex } = deterministicShuffleOptions(answer, distractors, i + mcqs.length);

    mcqs.push({
      id: `note-mcq-${Date.now().toString(36)}-${mcqs.length + 1}`,
      mainCategory: subjectFocus || 'Notes Practice',
      subCategory: 'PDF Notes Quiz',
      subject: subjectFocus || 'Uploaded Notes',
      difficulty: 'Medium',
      question: qText,
      options,
      correctIndex,
      explanation: `From your notes: ${sent}`,
      source: 'notes-converter',
      engine: 'offline',
    });
  }

  if (mcqs.length === 0) {
    throw new Error('Could not extract factual quiz items from these notes. Try adding clearer bullet points or configure an AI API key for deep AI quiz generation.');
  }

  return mcqs;
}

function safeParseJsonArray(rawText) {
  const cleaned = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const parsed = JSON.parse(slice.replace(/,\s*([}\]])/g, '$1'));
  return Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
}

/**
 * Generates MCQs, correct answers, and explanations from extracted PDF/study notes.
 * Order:
 * 1) Server AI route (/api/ai/notes-to-quiz) using Cloudflare Workers env secrets
 * 2) Admin's locally saved AI provider key (if present in browser)
 * 3) Built-in Smart Study-Note Extractor (zero API key required)
 */
export async function generateQuizFromNotes({
  noteText = '',
  count = 10,
  subjectFocus = '',
  difficulty = 'Medium',
  preferredProvider = 'gemini',
} = {}) {
  const trimmedNotes = String(noteText || '').trim();
  if (trimmedNotes.length < 40) {
    throw new Error('Please upload a PDF or paste at least 40 characters of study notes.');
  }

  const safeCount = Math.min(20, Math.max(3, Number(count) || 10));
  const clippedNotes = trimmedNotes.slice(0, 14000);

  // 1. Try Server AI Endpoint (/api/ai/notes-to-quiz)
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/ai/notes-to-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteText: clippedNotes,
          count: safeCount,
          subjectFocus,
          difficulty,
          provider: preferredProvider,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && Array.isArray(data.questions) && data.questions.length > 0) {
        return {
          engine: 'ai',
          provider: data.provider || preferredProvider,
          modelUsed: data.modelUsed || '',
          questions: data.questions,
        };
      }
    } catch (_) {}
  }

  // 2. Check Admin local AI config if present
  if (typeof window !== 'undefined') {
    try {
      const rawCfg = window.localStorage.getItem('gk_india_academy_ai_keys_v1');
      if (rawCfg) {
        const { buildCandidateModels, callProviderRaw, pickBestCostModel } = await import('./aiProviders.js');
        const configs = JSON.parse(rawCfg);
        for (const pid of [preferredProvider, 'gemini', 'groq', 'openai', 'openrouter']) {
          const cfg = configs?.[pid];
          if (cfg?.apiKey?.trim()) {
            const prompt = `Read these study notes carefully and generate ${safeCount} high-yield competitive exam MCQs with 4 options, exact correctIndex (0-3), and a clear 1-sentence explanation grounded ONLY in the notes.
${subjectFocus ? `Focus/Topic: ${subjectFocus}\n` : ''}Difficulty: ${difficulty}
Notes:
"""
${clippedNotes}
"""

Return STRICT JSON array:
[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]`;
            const candidates = buildCandidateModels(pid, cfg.availableModels || [], difficulty, cfg.model);
            const modelToUse = candidates[0] || pickBestCostModel(pid, cfg.availableModels || [], difficulty);
            const rawReply = await callProviderRaw(pid, cfg.apiKey, modelToUse, prompt, {
              maxTokens: Math.max(1800, safeCount * 320),
              expectJson: true,
            });
            const list = safeParseJsonArray(rawReply);
            const formatted = list
              .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4)
              .map((q, idx) => ({
                id: `note-ai-${Date.now().toString(36)}-${idx + 1}`,
                mainCategory: subjectFocus || 'Notes Practice',
                subCategory: 'PDF Notes Quiz',
                subject: subjectFocus || 'Uploaded Notes',
                difficulty,
                question: q.question.trim(),
                options: q.options.slice(0, 4).map((o) => String(o).trim()),
                correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
                explanation: String(q.explanation || '').trim(),
                source: 'notes-converter',
                engine: 'ai',
              }));
            if (formatted.length > 0) {
              return {
                engine: 'ai',
                provider: pid,
                modelUsed: modelToUse,
                questions: formatted,
              };
            }
          }
        }
      }
    } catch (_) {}
  }

  // 3. Zero-key Smart Note Extractor Fallback
  const offlineQuestions = generateQuizFromNotesOffline(trimmedNotes, safeCount, subjectFocus);
  return {
    engine: 'offline',
    provider: 'smart-note-extractor',
    modelUsed: 'Built-in Extractor',
    questions: offlineQuestions,
  };
}
