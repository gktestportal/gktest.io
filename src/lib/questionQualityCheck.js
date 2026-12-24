/**
 * Deterministic Question Quality Assurance Engine for GKTest Academy:
 * 1. Grammar Check (typos, punctuation, capitalization, repeated words, article/grammar slips + safe auto-fix)
 * 2. Answer Accuracy Check (duplicate options, invalid index, explanation-to-option contradiction / alignment)
 * 3. Duplicate Question Check (exact DB, exact batch, similar DB >= 86%)
 * 4. Combined Auto-Check Summary for Single & Bulk Question Posting
 */

import { detectBatchDuplicates, normalizeQuestionKey, sanitizeImportedText } from './bulkQuestionParser.js';

const COMMON_TYPO_MAP = new Map([
  ['capial', 'capital'],
  ['captial', 'capital'],
  ['goverment', 'government'],
  ['governmant', 'government'],
  ['govrnment', 'government'],
  ['constituton', 'constitution'],
  ['constituiton', 'constitution'],
  ['independance', 'independence'],
  ['independant', 'independent'],
  ['parliment', 'parliament'],
  ['parliamant', 'parliament'],
  ['ministor', 'minister'],
  ['cheif', 'chief'],
  ['wich', 'which'],
  ['whihc', 'which'],
  ['waht', 'what'],
  ['whre', 'where'],
  ['recieve', 'receive'],
  ['seperate', 'separate'],
  ['occured', 'occurred'],
  ['untill', 'until'],
  ['definately', 'definitely'],
  ['langauge', 'language'],
  ['geograpy', 'geography'],
  ['scince', 'science'],
  ['mathmatics', 'mathematics'],
  ['histroy', 'history'],
  ['presedent', 'president'],
  ['artical', 'article'],
  ['amendent', 'amendment'],
  ['amendmant', 'amendment'],
  ['temprature', 'temperature'],
  ['enviroment', 'environment'],
  ['knowlege', 'knowledge'],
  ['quetion', 'question'],
  ['queston', 'question'],
  ['anwser', 'answer'],
  ['answar', 'answer'],
  ['explanaton', 'explanation'],
  ['explaination', 'explanation'],
  ['firstly', 'first'],
  ['inventedby', 'invented by'],
  ['knownas', 'known as'],
  ['locatedin', 'located in'],
  ['capitalof', 'capital of'],
  ['teh', 'the'],
  ['hte', 'the'],
  ['formd', 'formed'],
  ['fouded', 'founded'],
  ['establised', 'established'],
  ['importent', 'important'],
  ['diffrent', 'different'],
  ['nationl', 'national'],
  ['internatonal', 'international'],
  ['economcs', 'economics'],
  ['poltics', 'politics'],
]);

const GRAMMAR_PHRASE_FIXES = [
  { re: /\bdid\s+not\s+went\b/gi, replace: 'did not go', label: "Grammar: 'did not went' -> 'did not go'" },
  { re: /\bhas\s+wrote\b/gi, replace: 'has written', label: "Grammar: 'has wrote' -> 'has written'" },
  { re: /\bwas\s+wrote\b/gi, replace: 'was written', label: "Grammar: 'was wrote' -> 'was written'" },
  { re: /\bwas\s+found\s+by\b/gi, replace: 'was founded by', label: "Grammar: 'was found by' -> 'was founded by'" },
  { re: /\bis\s+know\s+as\b/gi, replace: 'is known as', label: "Grammar: 'is know as' -> 'is known as'" },
  { re: /\bare\s+know\s+as\b/gi, replace: 'are known as', label: "Grammar: 'are know as' -> 'are known as'" },
  { re: /\bwas\s+establish\b/gi, replace: 'was established', label: "Grammar: 'was establish' -> 'was established'" },
  { re: /\bdoes\s+not\s+has\b/gi, replace: 'does not have', label: "Grammar: 'does not has' -> 'does not have'" },
  { re: /\bWhich\s+of\s+following\b/g, replace: 'Which of the following', label: "Grammar: 'Which of following' -> 'Which of the following'" },
  { re: /\bwhich\s+of\s+following\b/g, replace: 'which of the following', label: "Grammar: 'which of following' -> 'which of the following'" },
  { re: /\bWho\s+are\s+the\s+first\b/g, replace: 'Who was the first', label: "Grammar: 'Who are the first' -> 'Who was the first'" },
];

const VOWEL_SOUND_CONSONANTS = /^(hour|honest|honor|honour|heir)/i;
const CONSONANT_SOUND_VOWELS = /^(uni|use|user|useful|usual|euro|one|once|utensil|uk)/i;

function matchCase(sourceWord, replacement) {
  if (!sourceWord) return replacement;
  if (sourceWord === sourceWord.toUpperCase() && sourceWord.length > 1) {
    return replacement.toUpperCase();
  }
  if (/^[A-Z]/.test(sourceWord)) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function inspectAndFixText(rawText, { mode = 'sentence' } = {}) {
  const original = sanitizeImportedText(rawText || '');
  if (!original) {
    return { original: '', fixed: '', issues: [] };
  }

  const issues = [];
  let text = original;

  // 1. Multiple spaces / space before punctuation
  if (/\s{2,}/.test(text)) {
    issues.push('Extra consecutive spaces');
    text = text.replace(/\s{2,}/g, ' ');
  }
  if (/\s+([,?;:!])/.test(text)) {
    issues.push('Extra space before punctuation');
    text = text.replace(/\s+([,?;:!])/g, '$1');
  }
  // Missing space after comma (ignore numbers like 1,000)
  if (/([A-Za-z]),([A-Za-z])/.test(text)) {
    issues.push('Missing space after comma');
    text = text.replace(/([A-Za-z]),([A-Za-z])/g, '$1, $2');
  }

  // 2. Repeated consecutive words ("the the", "is is")
  const repeatRe = /\b([A-Za-z]{2,})\s+\1\b/gi;
  if (repeatRe.test(text)) {
    issues.push('Repeated consecutive word');
    text = text.replace(/\b([A-Za-z]{2,})\s+\1\b/gi, '$1');
  }

  // 3. Common spelling typos
  text = text.replace(/\b([A-Za-z]+)\b/g, (word) => {
    const fixedWord = COMMON_TYPO_MAP.get(word.toLowerCase());
    if (fixedWord) {
      const cased = matchCase(word, fixedWord);
      issues.push(`Typo '${word}' -> '${cased}'`);
      return cased;
    }
    return word;
  });

  // 4. Common Indian exam grammar phrase slips
  for (const rule of GRAMMAR_PHRASE_FIXES) {
    if (rule.re.test(text)) {
      issues.push(rule.label);
      text = text.replace(rule.re, rule.replace);
    }
  }

  // 5. Article 'a' / 'an' checks on non-option sentences
  if (mode !== 'option') {
    text = text.replace(/\b(a|an)\s+([A-Za-z]{3,})\b/gi, (full, art, nextWord) => {
      const lowerArt = art.toLowerCase();
      const lowerNext = nextWord.toLowerCase();
      const needsAn =
        (/^[aeiou]/.test(lowerNext) && !CONSONANT_SOUND_VOWELS.test(lowerNext)) ||
        VOWEL_SOUND_CONSONANTS.test(lowerNext);
      if (lowerArt === 'a' && needsAn) {
        const rep = matchCase(art, 'an');
        issues.push(`Article '${art} ${nextWord}' -> '${rep} ${nextWord}'`);
        return `${rep} ${nextWord}`;
      }
      if (lowerArt === 'an' && !needsAn) {
        const rep = matchCase(art, 'a');
        issues.push(`Article '${art} ${nextWord}' -> '${rep} ${nextWord}'`);
        return `${rep} ${nextWord}`;
      }
      return full;
    });
  }

  // 6. Capitalize standalone lowercase "i"
  if (/\s+i\s+/.test(` ${text} `) && mode !== 'option') {
    text = text.replace(/(^|\s)i(\s|$|['’])/g, (m, p1, p2) => {
      issues.push("Lowercase pronoun 'i' -> 'I'");
      return `${p1}I${p2}`;
    });
  }

  // 7. Leading capitalization (skip numeric starts or math expressions)
  if (/^[a-z]/.test(text)) {
    issues.push(mode === 'question' ? 'Question starts with lowercase letter' : mode === 'explanation' ? 'Explanation starts with lowercase letter' : 'Option starts with lowercase letter');
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  // 8. Question mark / sentence ending punctuation
  if (mode === 'question') {
    const endsFillBlank = /_{2,}\s*\.?$/.test(text);
    const endsPunct = /[?!.:]$/.test(text);
    if (!endsFillBlank && !endsPunct && text.length >= 6) {
      issues.push("Question missing '?' at the end");
      text = `${text}?`;
    }
  } else if (mode === 'explanation' && text.length >= 6 && !/[.!?]$/.test(text)) {
    issues.push("Explanation missing '.' at the end");
    text = `${text}.`;
  }

  // Deduplicate identical issue descriptions
  const uniqueIssues = [...new Set(issues)];
  return {
    original,
    fixed: text,
    issues: uniqueIssues,
  };
}

/**
 * 1. GRAMMAR CHECK
 */
export function runGrammarCheck({ question = '', options = [], explanation = '' } = {}) {
  const qCheck = inspectAndFixText(question, { mode: 'question' });
  const optChecks = [0, 1, 2, 3].map((i) => inspectAndFixText(options[i] || '', { mode: 'option' }));
  const expCheck = explanation ? inspectAndFixText(explanation, { mode: 'explanation' }) : { original: '', fixed: '', issues: [] };

  const issues = [];
  for (const iss of qCheck.issues) issues.push(iss);
  optChecks.forEach((oc, idx) => {
    const letter = ['A', 'B', 'C', 'D'][idx];
    for (const iss of oc.issues) {
      issues.push(`Option ${letter}: ${iss}`);
    }
  });
  for (const iss of expCheck.issues) {
    issues.push(`Explanation: ${iss}`);
  }

  const fixedOptions = optChecks.map((o) => o.fixed);
  const hasAutoFix =
    qCheck.fixed !== qCheck.original ||
    expCheck.fixed !== expCheck.original ||
    optChecks.some((o) => o.fixed !== o.original);

  return {
    status: issues.length === 0 ? 'pass' : 'warning',
    issueCount: issues.length,
    issues,
    hasAutoFix,
    fixed: {
      question: qCheck.fixed,
      options: fixedOptions,
      explanation: expCheck.fixed,
    },
  };
}

/**
 * 2. ANSWER ACCURACY CHECK
 * Validates option integrity, uniqueness, and alignment between explanation and selected correctIndex.
 */
export function runAnswerAccuracyCheck({
  question = '',
  options = [],
  correctIndex = null,
  explanation = '',
} = {}) {
  const issues = [];
  let status = 'pass';
  let suggestedCorrectIndex = null;

  const cleanOpts = [0, 1, 2, 3].map((i) => sanitizeImportedText(options[i] || ''));
  const hasAllOpts = cleanOpts.every((o) => o.length > 0);
  const validIdx =
    correctIndex !== null &&
    correctIndex !== '' &&
    !Number.isNaN(Number(correctIndex)) &&
    Number(correctIndex) >= 0 &&
    Number(correctIndex) <= 3;

  if (!hasAllOpts) {
    status = 'fail';
    issues.push('One or more answer options (A–D) are empty');
  }

  if (!validIdx) {
    status = 'fail';
    issues.push('Correct answer key (A–D) is missing or invalid');
  }

  // Check duplicate options
  const seenOpts = new Map();
  for (let i = 0; i < 4; i++) {
    const optNorm = cleanOpts[i].toLowerCase().replace(/\s+/g, ' ').trim();
    if (!optNorm) continue;
    if (seenOpts.has(optNorm)) {
      const prevLetter = ['A', 'B', 'C', 'D'][seenOpts.get(optNorm)];
      const curLetter = ['A', 'B', 'C', 'D'][i];
      status = 'fail';
      issues.push(`Option ${curLetter} duplicates Option ${prevLetter} ("${cleanOpts[i]}")`);
    } else {
      seenOpts.set(optNorm, i);
    }
  }

  // Check placeholder options
  const placeholderRe = /^(option\s*[a-d]|tbd|n\/a|\.\.\.|placeholder|test\s*option)$/i;
  for (let i = 0; i < 4; i++) {
    if (cleanOpts[i] && placeholderRe.test(cleanOpts[i])) {
      if (status !== 'fail') status = 'warning';
      issues.push(`Option ${['A', 'B', 'C', 'D'][i]} looks like placeholder text`);
    }
  }

  const cleanExp = sanitizeImportedText(explanation || '');
  const idx = validIdx ? Number(correctIndex) : -1;

  if (validIdx && cleanOpts[idx] && cleanExp) {
    // A) Does explanation explicitly name an option letter like "Answer is Option C" or "Correct option: (B)"?
    const explicitLetterMatch = cleanExp.match(
      /(?:correct\s+(?:answer|option)|right\s+(?:answer|option)|answer|ans)\s*(?:is|:)?\s*[\(\[]?\s*([A-D])\s*[\)\]]?(?:\b|$)/i
    );
    if (explicitLetterMatch) {
      const expIdx = explicitLetterMatch[1].toUpperCase().charCodeAt(0) - 65;
      if (expIdx >= 0 && expIdx <= 3 && expIdx !== idx) {
        status = 'fail';
        suggestedCorrectIndex = expIdx;
        issues.push(
          `Explanation cites Option ${['A', 'B', 'C', 'D'][expIdx]}, but selected answer is Option ${['A', 'B', 'C', 'D'][idx]}`
        );
      }
    }

    // B) Does explanation mention a wrong option verbatim while NOT mentioning the marked option?
    if (suggestedCorrectIndex === null) {
      const expLower = cleanExp.toLowerCase();
      const isGenericOpt = (txt) =>
        /^(all of the above|none of the above|both a and b|both \(a\) and \(b\)|neither a nor b|cannot be determined)$/i.test(
          txt.trim()
        );

      const selectedOpt = cleanOpts[idx];
      const selectedMatches =
        !isGenericOpt(selectedOpt) &&
        selectedOpt.length >= 3 &&
        expLower.includes(selectedOpt.toLowerCase());

      if (!selectedMatches && !isGenericOpt(selectedOpt)) {
        const conflictingIndices = [];
        for (let i = 0; i < 4; i++) {
          if (i === idx) continue;
          const candidate = cleanOpts[i];
          if (!candidate || candidate.length < 4 || isGenericOpt(candidate)) continue;
          // Word-boundary check to avoid partial false matches
          const escaped = candidate.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const wordRe = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
          if (wordRe.test(cleanExp)) {
            conflictingIndices.push(i);
          }
        }
        if (conflictingIndices.length === 1) {
          const conflictIdx = conflictingIndices[0];
          if (status !== 'fail') status = 'warning';
          suggestedCorrectIndex = conflictIdx;
          issues.push(
            `Explanation mentions "${cleanOpts[conflictIdx]}" (Option ${['A', 'B', 'C', 'D'][conflictIdx]}), not selected Option ${['A', 'B', 'C', 'D'][idx]} ("${selectedOpt}")`
          );
        }
      }
    }
  }

  // Self-answering clue check: Question stem literally contains the exact long correct answer? (only warn on long terms >= 8 chars)
  const qNorm = normalizeQuestionKey(question);
  if (validIdx && cleanOpts[idx] && cleanOpts[idx].length >= 10) {
    const optKey = normalizeQuestionKey(cleanOpts[idx]);
    if (optKey.length >= 10 && qNorm.includes(optKey)) {
      if (status === 'pass') status = 'warning';
      issues.push('Question stem already contains the exact correct answer text');
    }
  }

  return {
    status, // 'pass' | 'warning' | 'fail'
    issues,
    suggestedCorrectIndex,
    explanationVerified: Boolean(cleanExp && status === 'pass'),
  };
}

/**
 * 3. DUPLICATE QUESTION CHECK (Single Item helper)
 */
export function runDuplicateCheck(questionText = '', existingQuestions = []) {
  const cleanQ = sanitizeImportedText(questionText || '');
  if (cleanQ.length < 4) {
    return {
      status: 'pass',
      duplicateType: null,
      duplicateMatch: null,
      message: '',
    };
  }
  const [checked] = detectBatchDuplicates([{ orderIndex: 1, question: cleanQ }], existingQuestions);
  if (!checked?.duplicateType) {
    return {
      status: 'pass',
      duplicateType: null,
      duplicateMatch: null,
      message: 'No duplicate found in question bank',
    };
  }

  const msg =
    checked.duplicateType === 'exact_db'
      ? `Exact duplicate of existing MCQ: "${checked.duplicateMatch?.question}"`
      : checked.duplicateType === 'similar_db'
      ? `${checked.duplicateMatch?.similarity}% similar to existing MCQ: "${checked.duplicateMatch?.question}"`
      : 'Duplicate question detected';

  return {
    status: 'duplicate',
    duplicateType: checked.duplicateType,
    duplicateMatch: checked.duplicateMatch,
    message: msg,
  };
}

/**
 * 4. FULL COMBINED AUTO-CHECK FOR SINGLE QUESTION OR PARSED ITEM
 */
export function runFullQuestionCheck(item, existingQuestions = null) {
  const grammar = runGrammarCheck(item);
  const accuracy = runAnswerAccuracyCheck(item);
  const duplicate = Array.isArray(existingQuestions)
    ? runDuplicateCheck(item.question, existingQuestions)
    : {
        status: item.duplicateType ? 'duplicate' : 'pass',
        duplicateType: item.duplicateType || null,
        duplicateMatch: item.duplicateMatch || null,
        message: item.duplicateType ? 'Duplicate detected' : 'No duplicate found',
      };

  const hasAiConflict = Boolean(item.aiCheck?.status === 'fail');
  const readyToAutoPost =
    accuracy.status !== 'fail' &&
    duplicate.status !== 'duplicate' &&
    !hasAiConflict &&
    grammar.fixed.question.length >= 4;

  return {
    grammar,
    accuracy,
    duplicate,
    readyToAutoPost,
  };
}

/**
 * Applies deterministic grammar auto-fixes safely to an item without mutating answers or meaning.
 */
export function applyGrammarFixToItem(item) {
  const grammar = runGrammarCheck(item);
  const changed = grammar.hasAutoFix;
  return {
    ...item,
    question: grammar.fixed.question || item.question,
    options: [0, 1, 2, 3].map((i) => grammar.fixed.options[i] || item.options?.[i] || ''),
    explanation: item.explanation ? grammar.fixed.explanation : item.explanation,
    grammarApplied: item.grammarApplied || changed,
  };
}

/**
 * Restores a question item back to its original pre-formatted / pre-edited snapshot.
 */
export function restoreOriginalItem(item) {
  const orig = item?.originalSnapshot;
  if (!orig) return item;
  return {
    ...item,
    question: orig.question || '',
    options: [0, 1, 2, 3].map((i) => orig.options?.[i] || ''),
    correctIndex: orig.correctIndex ?? null,
    rawAnswer: orig.rawAnswer || '',
    explanation: orig.explanation || '',
    grammarApplied: false,
    approved: false,
  };
}

/**
 * Computes strict structural status (GREEN | YELLOW | RED) independently from Grammar status.
 * Blank explanation is completely valid and NEVER causes YELLOW or RED.
 */
export function computeStructuralValidationLevel(item, accuracy) {
  const hasBlankReq =
    !item.question ||
    item.question.trim().length < 4 ||
    item.missingOptions ||
    item.missingAnswer ||
    item.correctIndex === null ||
    item.correctIndex === undefined;
  const hasDupOpts = (accuracy?.issues || []).some((m) => /duplicates Option/i.test(m));

  if (hasBlankReq || hasDupOpts) {
    return 'red'; // Required question information missing or structurally invalid
  }
  const needsManualReview =
    Boolean(item.duplicateType) ||
    accuracy?.status === 'fail' ||
    accuracy?.status === 'warning' ||
    item.aiCheck?.status === 'fail';

  if (needsManualReview) {
    return 'yellow'; // Requires manual review (duplicate / explanation-answer conflict)
  }
  return 'green'; // Question structure valid (even with blank explanation)
}

/**
 * Augments an entire parsed bulk batch with Grammar + Answer Accuracy + GREEN/YELLOW/RED checks
 * (duplicateType/duplicateMatch are preserved from detectBatchDuplicates).
 */
export function evaluateBatchQuality(items = []) {
  return items.map((item) => {
    const grammar = runGrammarCheck(item);
    const accuracy = runAnswerAccuracyCheck(item);
    const validationLevel = computeStructuralValidationLevel(item, accuracy);
    const cleanForAutoPost = validationLevel === 'green';

    return {
      ...item,
      grammarCheck: grammar,
      accuracyCheck: accuracy,
      validationLevel,
      cleanForAutoPost,
    };
  });
}

export function summarizeBatchQuality(items = []) {
  const evaluated = items.map((it) =>
    it.grammarCheck && it.accuracyCheck && it.validationLevel
      ? it
      : {
          ...it,
          grammarCheck: runGrammarCheck(it),
          accuracyCheck: runAnswerAccuracyCheck(it),
          validationLevel: computeStructuralValidationLevel(it, runAnswerAccuracyCheck(it)),
        }
  );
  return {
    greenCount: evaluated.filter((it) => it.validationLevel === 'green').length,
    yellowCount: evaluated.filter((it) => it.validationLevel === 'yellow').length,
    redCount: evaluated.filter((it) => it.validationLevel === 'red').length,
    approvedCount: evaluated.filter((it) => Boolean(it.approved) && it.validationLevel !== 'red').length,
    correctedCount: evaluated.filter((it) => Boolean(it.grammarApplied)).length,
    grammarIssues: evaluated.filter((it) => it.grammarCheck.status !== 'pass').length,
    grammarFixable: evaluated.filter((it) => it.grammarCheck.hasAutoFix).length,
    accuracyIssues: evaluated.filter(
      (it) => it.accuracyCheck.status === 'fail' || it.accuracyCheck.status === 'warning' || it.aiCheck?.status === 'fail'
    ).length,
    accuracyFails: evaluated.filter((it) => it.accuracyCheck.status === 'fail' || it.aiCheck?.status === 'fail').length,
    autoPostReady: evaluated.filter((it) => it.validationLevel === 'green').length,
  };
}
