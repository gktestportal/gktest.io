/**
 * Intelligent Bulk MCQ Parser & Duplicate Detector for GKTest Academy.
 * Strictly deterministic: never invents answers or explanations,
 * never guesses uncertain answer keys, and flags incomplete items as 'needs_review'.
 */

const NOISE_LINE_PATTERNS = [
  /^\s*page\s+\d+(\s+of\s+\d+)?\s*$/i,
  /^\s*-{2,}\s*page\s*\d*\s*-{2,}\s*$/i,
  /^\s*[-_=*]{4,}\s*$/,
  /^\s*(copyright|©|\(c\))\s+/i,
  /^\s*https?:\/\/\S+\s*$/i,
  /^\s*www\.\S+\s*$/i,
  /^\s*(download\s+(more\s+)?(pdf|notes|mcq)|join\s+telegram|subscribe\s+(now|to))\b.*$/i,
  /^\s*\[\s*\d+\s*\]\s*$/,
];

const QUESTION_START_RE =
  /^\s*(?:(?:Q(?:uestion|ues)?\.?\s*(?:No\.?\s*)?#?\s*\d{1,4}\s*[\.):\-–]?)|(?:Q(?:uestion|ues)?\s*[\.:])|(?:\(\s*\d{1,4}\s*\))|(?:\d{1,4}\s*[\.\):]))(?:\s+(.*)|\s*$)/i;

const OPTIONS_HEADER_RE = /^\s*(?:options|choices)\s*[:\-]?\s*$/i;

const ANSWER_LINE_RE =
  /^\s*(?:correct\s+answer|correct\s+option|right\s+answer|answer\s+key|answer|ans|key)\s*(?:is)?\s*[:\-–=]\s*(.+?)\s*$/i;

const EXPLANATION_START_RE =
  /^\s*(?:explanation|solution|reason|sol|exp|hint|note|rationale)\s*[:\-–=]\s*(.*)\s*$/i;

// Option splitters: matches A) / A. / (A) / [A] / Option A: or 1. / (1) / [1]
const OPTION_LINE_LETTER_RE =
  /^\s*(?:option\s+([A-Da-d])\s*[:\.\)\-]|(?:\(\s*([A-Da-d])\s*\)|\[\s*([A-Da-d])\s*\]|([A-Da-d])\s*[\)\.\:]))\s*(.+?)\s*$/i;
const OPTION_LINE_NUM_RE = /^\s*(?:\(\s*([1-4])\s*\)|\[\s*([1-4])\s*\]|([1-4])\s*[\)\.])\s*(.+?)\s*$/;
const OPTION_LINE_ROMAN_RE = /^\s*(?:\(\s*(i|ii|iii|iv)\s*\)|(i|ii|iii|iv)\s*[\)\.])\s*(.+?)\s*$/i;

const ROMAN_TO_IDX = { i: 0, ii: 1, iii: 2, iv: 3 };

export function sanitizeImportedText(value = '') {
  return String(value || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function normalizeQuestionKey(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/^(?:q(?:uestion|ues)?\.?\s*(?:no\.?\s*)?\d*\s*[\.):\-–]?|\(\d+\)|\d+[\.\):])\s*/i, '')
    .replace(/[^a-z0-9\u0900-\u097f\u0b00-\u0b7f\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function diceSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0;
  const bigrams = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  let matches = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigrams.get(bg) || 0;
    if (count > 0) {
      bigrams.set(bg, count - 1);
      matches++;
    }
  }
  return (2 * matches) / (a.length + b.length - 2);
}

function cleanRawInputLines(rawText = '') {
  const normalized = String(rawText || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  const lines = normalized.split('\n');
  const cleaned = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      cleaned.push('');
      continue;
    }
    if (NOISE_LINE_PATTERNS.some((re) => re.test(trimmed))) {
      continue;
    }
    // Only split inline Answer / Explanation markers when line does NOT already start as an Explanation
    let expanded = trimmed;
    if (!EXPLANATION_START_RE.test(trimmed)) {
      expanded = trimmed
        .replace(
          /\s+(?=(?:correct\s+answer|correct\s+option|right\s+answer|answer\s+key|answer|ans)\s*(?:is)?\s*[:\-–=])/gi,
          '\n'
        )
        .replace(/\s+(?=(?:explanation|solution|reason)\s*[:\-–=])/gi, '\n');
    }
    expanded = expanded
      .replace(
        /\s+(?=(?:Q(?:uestion|ues)?\.?\s*(?:No\.?\s*)?#?\s*\d{1,4}\s*[:\.\)\-–]|Question\s*:))/gi,
        '\n'
      )
      .replace(
        /(?<=[A-Za-z0-9\)\.\?!])\s+(?=[1-9]\d{0,2}\s*[\.\)]\s+(?:What|Who|Which|Where|When|Why|How|Name|Select|Choose|Consider|Match|Assertion|Find|Calculate|Identify)\b)/g,
        '\n'
      );

    for (const sub of expanded.split('\n')) {
      // Strip trailing page tags stuck inline like "... Delhi Page 4"
      const withoutInlinePage = sub.replace(/\s+(?:page\s+\d+(?:\s+of\s+\d+)?)\s*$/i, '').trim();
      if (withoutInlinePage) {
        cleaned.push(withoutInlinePage);
      }
    }
  }
  return cleaned;
}

/**
 * Splits a single line containing multiple inline options like:
 * "A) Venus B) Mars C) Jupiter D) Saturn" or "(1) Ashoka (2) Chandragupta (3) Bindusara (4) Harsha"
 */
function tryExtractInlineOptions(line) {
  const optWordTokens = [...line.matchAll(/(?:^|\s)option\s+([A-Da-d])\s*[:\.\)\-]\s*/gi)];
  if (optWordTokens.length >= 2) {
    const found = {};
    for (let i = 0; i < optWordTokens.length; i++) {
      const m = optWordTokens[i];
      const letter = m[1].toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      const start = m.index + m[0].length;
      const end = i + 1 < optWordTokens.length ? optWordTokens[i + 1].index : line.length;
      const val = sanitizeImportedText(line.slice(start, end));
      if (idx >= 0 && idx <= 3 && val) found[idx] = val;
    }
    if (Object.keys(found).length >= 2) {
      return {
        prefixText: sanitizeImportedText(line.slice(0, optWordTokens[0].index)),
        optionsMap: found,
      };
    }
  }

  const letterTokens = [...line.matchAll(/(?:^|\s)(?:\(\s*([A-Da-d])\s*\)|\[\s*([A-Da-d])\s*\]|([A-Da-d])\s*[\)\.\:])\s+/g)];
  if (letterTokens.length >= 2) {
    const found = {};
    for (let i = 0; i < letterTokens.length; i++) {
      const m = letterTokens[i];
      const letter = (m[1] || m[2] || m[3] || '').toUpperCase();
      const idx = letter.charCodeAt(0) - 65;
      const start = m.index + m[0].length;
      const end = i + 1 < letterTokens.length ? letterTokens[i + 1].index : line.length;
      const val = sanitizeImportedText(line.slice(start, end));
      if (idx >= 0 && idx <= 3 && val) {
        found[idx] = val;
      }
    }
    if (Object.keys(found).length >= 2) {
      return {
        prefixText: sanitizeImportedText(line.slice(0, letterTokens[0].index)),
        optionsMap: found,
      };
    }
  }

  const numTokens = [...line.matchAll(/(?:^|\s)(?:\(\s*([1-4])\s*\)|\[\s*([1-4])\s*\])\s+/g)];
  if (numTokens.length >= 2) {
    const found = {};
    for (let i = 0; i < numTokens.length; i++) {
      const m = numTokens[i];
      const idx = Number(m[1] || m[2]) - 1;
      const start = m.index + m[0].length;
      const end = i + 1 < numTokens.length ? numTokens[i + 1].index : line.length;
      const val = sanitizeImportedText(line.slice(start, end));
      if (idx >= 0 && idx <= 3 && val) {
        found[idx] = val;
      }
    }
    if (Object.keys(found).length >= 2) {
      return {
        prefixText: sanitizeImportedText(line.slice(0, numTokens[0].index)),
        optionsMap: found,
      };
    }
  }
  return null;
}

function matchSingleOptionLine(line, allowNumericOptions) {
  const inline = tryExtractInlineOptions(line);
  if (inline) return { inline };

  const lm = line.match(OPTION_LINE_LETTER_RE);
  if (lm) {
    const letter = (lm[1] || lm[2] || lm[3] || lm[4] || '').toUpperCase();
    const idx = letter.charCodeAt(0) - 65;
    if (idx >= 0 && idx <= 3) {
      return { index: idx, text: sanitizeImportedText(lm[5]) };
    }
  }

  if (allowNumericOptions) {
    const nm = line.match(OPTION_LINE_NUM_RE);
    if (nm) {
      const idx = Number(nm[1] || nm[2] || nm[3]) - 1;
      if (idx >= 0 && idx <= 3) {
        return { index: idx, text: sanitizeImportedText(nm[4]) };
      }
    }
  }

  const rm = line.match(OPTION_LINE_ROMAN_RE);
  if (rm) {
    const rom = (rm[1] || rm[2] || '').toLowerCase();
    if (rom in ROMAN_TO_IDX) {
      return { index: ROMAN_TO_IDX[rom], text: sanitizeImportedText(rm[3]) };
    }
  }

  return null;
}

/**
 * Splits cleaned lines into raw block arrays.
 * A new question block starts when:
 * - Current block already saw options/answer and we encounter a new question start line, OR
 * - Explicit Q-prefix (`Q.`, `Q.1`, `Question:`, `Question 2:`), OR
 * - Numbered line `1.` / `2.` when NOT inside an empty question stem (i.e. current block already has text or options, or numeric pattern looks like Q-numbering rather than options 1-4 right after a question stem).
 */
function splitIntoQuestionBlocks(lines) {
  const blocks = [];
  let current = [];
  let state = { hasQuestionText: false, optionCount: 0, hasLetterOptions: false, hasAnswer: false, inExplanation: false };

  const pushCurrent = () => {
    const trimmed = current.filter((l) => l.length > 0);
    if (trimmed.length > 0) blocks.push(trimmed);
    current = [];
    state = { hasQuestionText: false, optionCount: 0, hasLetterOptions: false, hasAnswer: false, inExplanation: false };
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) {
      continue;
    }

    const isExplicitQ = /^\s*(?:Q(?:uestion|ues)?\.?\s*(?:No\.?\s*)?#?\d*\s*[:\.\)\-–]?)/i.test(line);
    const isNumberedStart = /^\s*(?:\(\s*\d{1,4}\s*\)|\d{1,4}\s*[\.\):])(?:\s+.+|\s*$)/.test(line);
    const numMatch = line.match(/^\s*(?:\(\s*(\d{1,4})\s*\)|(\d{1,4})\s*[\.\):])/);
    const numVal = numMatch ? Number(numMatch[1] || numMatch[2]) : null;

    const looksLikeNumericOptionInsideStem =
      !isExplicitQ &&
      isNumberedStart &&
      numVal !== null &&
      numVal >= 1 &&
      numVal <= 4 &&
      state.hasQuestionText &&
      !state.hasLetterOptions &&
      state.optionCount < 4 &&
      !state.hasAnswer &&
      !state.inExplanation &&
      (state.optionCount > 0 || numVal === 1);

    const isNewQuestion =
      current.length > 0 &&
      (isExplicitQ ||
        (isNumberedStart &&
          !looksLikeNumericOptionInsideStem &&
          (state.optionCount >= 2 || state.hasAnswer || state.inExplanation)));

    if (isNewQuestion) {
      pushCurrent();
    }

    current.push(line);

    if (ANSWER_LINE_RE.test(line)) {
      state.hasAnswer = true;
      state.inExplanation = false;
    } else if (EXPLANATION_START_RE.test(line)) {
      state.inExplanation = true;
    } else if (
      OPTION_LINE_LETTER_RE.test(line) ||
      (looksLikeNumericOptionInsideStem && OPTION_LINE_NUM_RE.test(line)) ||
      tryExtractInlineOptions(line)
    ) {
      const inline = tryExtractInlineOptions(line);
      if (OPTION_LINE_LETTER_RE.test(line) || (inline && !/^\s*\([1-4]\)/.test(line))) {
        state.hasLetterOptions = true;
      }
      if (inline) {
        state.optionCount += Object.keys(inline.optionsMap).length;
      } else {
        state.optionCount += 1;
      }
      state.inExplanation = false;
    } else if (!OPTIONS_HEADER_RE.test(line) && !state.inExplanation && state.optionCount === 0) {
      state.hasQuestionText = true;
    }
  }

  pushCurrent();
  return blocks;
}

function resolveCorrectAnswer(rawAns, options) {
  if (!rawAns) return null;
  const cleaned = sanitizeImportedText(rawAns);
  if (!cleaned) return null;

  // Check if someone put explanation inline after answer like "B. New Delhi - Explanation: ..."
  // Only look at main answer token first
  // Pattern 1: Single letter A-D optionally wrapped in (), [], or followed by . / ) / - / space
  const letterMatch = cleaned.match(/^(?:option\s*)?(?:\(\s*([A-Da-d])\s*\)|\[\s*([A-Da-d])\s*\]|([A-Da-d]))(?:\s*[\.\)\-–:]|\s*$)/i);
  if (letterMatch) {
    const ch = (letterMatch[1] || letterMatch[2] || letterMatch[3]).toUpperCase();
    const idx = ch.charCodeAt(0) - 65;
    if (idx >= 0 && idx <= 3) return idx;
  }

  // Pattern 2: Number 1-4 optionally wrapped in () / [] / option 2
  const numMatch = cleaned.match(/^(?:option\s*)?(?:\(\s*([1-4])\s*\)|\[\s*([1-4])\s*\]|([1-4]))(?:\s*[\.\)\-–:]|\s*$)/i);
  if (numMatch) {
    const n = Number(numMatch[1] || numMatch[2] || numMatch[3]);
    if (n >= 1 && n <= 4) return n - 1;
  }

  // Pattern 3: Prefix letter before full text like "B) Mars" or "A. Dr. Rajendra Prasad"
  const prefixTextMatch = cleaned.match(/^(?:\(\s*([A-Da-d1-4])\s*\)|([A-Da-d1-4])\s*[\)\.\:])\s+(.+)$/i);
  if (prefixTextMatch) {
    const token = (prefixTextMatch[1] || prefixTextMatch[2]).toUpperCase();
    if (/[A-D]/.test(token)) return token.charCodeAt(0) - 65;
    const n = Number(token);
    if (n >= 1 && n <= 4) return n - 1;
  }

  // Pattern 4: Exact full-text match against one of the options (case-insensitive)
  const normAns = cleaned.toLowerCase();
  const exactIdx = options.findIndex((o) => o && o.trim().toLowerCase() === normAns);
  if (exactIdx !== -1) return exactIdx;

  // Never guess uncertain answer keys!
  return null;
}

function parseSingleBlock(lines, rawIndex) {
  const questionLines = [];
  const options = ['', '', '', ''];
  let rawAnswer = '';
  const explanationLines = [];

  let phase = 'stem'; // 'stem' | 'options' | 'explanation'
  let lastOptionIdx = -1;

  // Pre-scan to see if block uses letter options; only treat 1-4 as numeric options if stem already exists and no A-D lines exist
  const hasLetterOpts = lines.some(
    (l) => OPTION_LINE_LETTER_RE.test(l) || Boolean(tryExtractInlineOptions(l)?.optionsMap && Object.keys(tryExtractInlineOptions(l).optionsMap).length > 0 && !/^\s*\([1-4]\)/.test(l))
  );

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Check answer line (also handles inline "... Answer: B Explanation: ..." cleanly)
    const expInlineInAns = line.match(
      /^\s*(?:correct\s+answer|correct\s+option|right\s+answer|answer\s+key|answer|ans|key)\s*(?:is)?\s*[:\-–=]\s*(.+?)\s+(?:explanation|solution|reason|sol|exp)\s*[:\-–=]\s*(.+)$/i
    );
    if (expInlineInAns) {
      rawAnswer = sanitizeImportedText(expInlineInAns[1]);
      explanationLines.push(sanitizeImportedText(expInlineInAns[2]));
      phase = 'explanation';
      continue;
    }

    const ansMatch = line.match(ANSWER_LINE_RE);
    if (ansMatch) {
      rawAnswer = sanitizeImportedText(ansMatch[1]);
      phase = 'post-answer';
      continue;
    }

    const expMatch = line.match(EXPLANATION_START_RE);
    if (expMatch && (phase !== 'stem' || /^\s*(?:explanation|solution)\s*[:\-–=]/i.test(line))) {
      phase = 'explanation';
      if (expMatch[1]) explanationLines.push(sanitizeImportedText(expMatch[1]));
      continue;
    }

    if (OPTIONS_HEADER_RE.test(line)) {
      phase = 'options';
      continue;
    }

    // If first line in block, strip question numbering prefix cleanly while preserving body
    if (i === 0) {
      const qm = line.match(QUESTION_START_RE);
      if (qm) {
        line = sanitizeImportedText(qm[1] || '');
        if (!line) continue;
      }
    }

    // Attempt option parsing if we are in stem/options (and not explanation)
    if (phase !== 'explanation') {
      const allowNumeric = !hasLetterOpts && questionLines.length > 0;
      const optParsed = matchSingleOptionLine(line, allowNumeric);
      if (optParsed) {
        if (optParsed.inline) {
          if (optParsed.inline.prefixText && phase === 'stem') {
            questionLines.push(optParsed.inline.prefixText);
          }
          for (const [k, v] of Object.entries(optParsed.inline.optionsMap)) {
            const idx = Number(k);
            if (!options[idx]) options[idx] = v;
            lastOptionIdx = idx;
          }
          phase = 'options';
          continue;
        }
        if (optParsed.index >= 0 && optParsed.index <= 3) {
          options[optParsed.index] = optParsed.text;
          lastOptionIdx = optParsed.index;
          phase = 'options';
          continue;
        }
      }
    }

    if (phase === 'explanation') {
      explanationLines.push(sanitizeImportedText(line));
    } else if (phase === 'options' && lastOptionIdx >= 0 && lastOptionIdx <= 3) {
      // Continuation line of option if not empty
      options[lastOptionIdx] = `${options[lastOptionIdx]} ${sanitizeImportedText(line)}`.trim();
    } else {
      questionLines.push(sanitizeImportedText(line));
    }
  }

  const question = sanitizeImportedText(questionLines.join(' '));
  const cleanOptions = options.map((o) => sanitizeImportedText(o));
  const correctIndex = resolveCorrectAnswer(rawAnswer, cleanOptions);
  const explanation = sanitizeImportedText(explanationLines.join(' '));

  const missingOptionIndices = cleanOptions
    .map((o, idx) => (o ? null : idx))
    .filter((v) => v !== null);
  const hasAllOptions = missingOptionIndices.length === 0;
  const hasQuestion = question.length >= 4;
  const hasValidAnswer = correctIndex !== null && correctIndex >= 0 && correctIndex <= 3;
  const missingExplanation = !explanation;

  const issues = [];
  if (!hasQuestion) issues.push('Missing or incomplete question text');
  if (!hasAllOptions) {
    const missingLetters = missingOptionIndices.map((idx) => ['A', 'B', 'C', 'D'][idx]).join(', ');
    issues.push(`Missing option(s): ${missingLetters}`);
  }
  if (!hasValidAnswer) {
    issues.push(rawAnswer ? `Uncertain answer key ("${rawAnswer}")` : 'Missing answer key');
  }

  const status = issues.length === 0 ? 'valid' : 'needs_review';
  const rawBlockText = lines.join('\n');

  return {
    tempId: `bulk-${Date.now().toString(36)}-${rawIndex}-${Math.random().toString(36).slice(2, 6)}`,
    orderIndex: rawIndex + 1,
    question,
    options: cleanOptions,
    correctIndex,
    rawAnswer,
    explanation,
    rawBlockText,
    originalSnapshot: {
      question,
      options: [...cleanOptions],
      correctIndex,
      rawAnswer,
      explanation,
    },
    grammarApplied: false,
    approved: false,
    missingOptions: !hasAllOptions,
    missingAnswer: !hasValidAnswer,
    missingExplanation,
    status,
    issues,
    selected: status === 'valid',
    duplicateType: null, // populated by detectBatchDuplicates
    duplicateMatch: null,
  };
}

export function revalidateParsedItem(item) {
  const question = sanitizeImportedText(item.question || '');
  const options = [0, 1, 2, 3].map((i) => sanitizeImportedText(item.options?.[i] || ''));
  const correctIndex =
    item.correctIndex === 0 || item.correctIndex === 1 || item.correctIndex === 2 || item.correctIndex === 3
      ? Number(item.correctIndex)
      : null;
  const explanation = sanitizeImportedText(item.explanation || '');

  const missingIndices = options.map((o, idx) => (o ? null : idx)).filter((v) => v !== null);
  const issues = [];
  if (question.length < 4) issues.push('Missing or incomplete question text');
  if (missingIndices.length > 0) {
    issues.push(`Missing option(s): ${missingIndices.map((i) => ['A', 'B', 'C', 'D'][i]).join(', ')}`);
  }
  if (correctIndex === null) {
    issues.push(item.rawAnswer ? `Uncertain answer key ("${item.rawAnswer}")` : 'Missing answer key');
  }

  return {
    ...item,
    question,
    options,
    correctIndex,
    explanation,
    missingOptions: missingIndices.length > 0,
    missingAnswer: correctIndex === null,
    missingExplanation: !explanation,
    issues,
    status: issues.length === 0 ? 'valid' : 'needs_review',
  };
}

export function detectBatchDuplicates(parsedItems = [], existingQuestions = []) {
  const dbExactMap = new Map();
  const dbEntries = [];

  for (const eq of existingQuestions) {
    const key = normalizeQuestionKey(eq.question);
    if (!key) continue;
    if (!dbExactMap.has(key)) dbExactMap.set(key, eq);
    dbEntries.push({ key, q: eq });
  }

  const batchSeen = new Map();

  return parsedItems.map((item) => {
    const key = normalizeQuestionKey(item.question);
    if (!key) {
      return { ...item, duplicateType: null, duplicateMatch: null };
    }

    // 1. Exact duplicate in DB
    if (dbExactMap.has(key)) {
      const match = dbExactMap.get(key);
      return {
        ...item,
        duplicateType: 'exact_db',
        duplicateMatch: { id: match.id, question: match.question },
      };
    }

    // 2. Exact duplicate within same batch
    if (batchSeen.has(key)) {
      const firstOrder = batchSeen.get(key);
      return {
        ...item,
        duplicateType: 'exact_batch',
        duplicateMatch: { orderIndex: firstOrder },
      };
    }
    batchSeen.set(key, item.orderIndex);

    // 3. Fuzzy similarity check against DB (only for longer strings >= 18 chars)
    if (key.length >= 18) {
      for (const entry of dbEntries) {
        if (Math.abs(entry.key.length - key.length) > 18) continue;
        const sim = diceSimilarity(key, entry.key);
        if (sim >= 0.86) {
          return {
            ...item,
            duplicateType: 'similar_db',
            duplicateMatch: { id: entry.q.id, question: entry.q.question, similarity: Math.round(sim * 100) },
          };
        }
      }
    }

    return { ...item, duplicateType: null, duplicateMatch: null };
  });
}

export function summarizeParsedBatch(items = []) {
  return {
    total: items.length,
    valid: items.filter((i) => i.status === 'valid').length,
    missingOptions: items.filter((i) => i.missingOptions).length,
    missingAnswers: items.filter((i) => i.missingAnswer).length,
    missingExplanations: items.filter((i) => i.missingExplanation).length,
    duplicates: items.filter((i) => Boolean(i.duplicateType)).length,
    needsReview: items.filter((i) => i.status === 'needs_review').length,
  };
}

export function parseBulkQuestions(rawText = '', existingQuestions = []) {
  const lines = cleanRawInputLines(rawText);
  const blocks = splitIntoQuestionBlocks(lines);
  const parsed = blocks.map((blockLines, idx) => parseSingleBlock(blockLines, idx));
  const withDupes = detectBatchDuplicates(parsed, existingQuestions);
  return {
    items: withDupes,
    stats: summarizeParsedBatch(withDupes),
  };
}

export const BULK_SAMPLE_INPUT = `1. What is the capital of India?
A. Mumbai
B. New Delhi
C. Kolkata
D. Chennai
Answer: B
Explanation: New Delhi is the capital of India.

Q. Who founded the Maurya Empire?
(1) Ashoka
(2) Chandragupta Maurya
(3) Bindusara
(4) Harsha
Correct Answer: 2
Solution: Chandragupta Maurya founded the Maurya Empire.

Question: Which planet is known as the Red Planet?
Options:
A) Venus
B) Mars
C) Jupiter
D) Saturn
Ans: B
Reason: Mars appears reddish due to iron oxide on its surface.

4. Who was the first President of India?

A) Dr. Rajendra Prasad
B) Jawaharlal Nehru
C) Sardar Patel
D) Dr. S. Radhakrishnan

Correct Option: A`;
