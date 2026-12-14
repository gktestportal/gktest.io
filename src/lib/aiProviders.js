import { CATEGORY_TREE, DIFFICULTY_LEVELS, GEN_DEFAULTS, MAIN_CATEGORIES } from '@/data/questions';

export const AI_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    models: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash'],
    keyPlaceholder: 'AIza...',
    docsHint: 'aistudio.google.com',
  },
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.1-8b-instant',
    models: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
    keyPlaceholder: 'gsk_...',
    docsHint: 'console.groq.com',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    keyPlaceholder: 'sk-...',
    docsHint: 'platform.openai.com',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemini-2.0-flash-exp:free',
      'openai/gpt-4o-mini',
    ],
    keyPlaceholder: 'sk-or-...',
    docsHint: 'openrouter.ai',
  },
];

const NON_TEXT_MODEL_RE = /(tts|audio|image|imagen|embedding|vision|veo|lyria|robotics|computer-use|whisper|guard|moderation|realtime|aqa|live)/i;

export function filterTextModels(models = []) {
  return (models || []).filter((id) => typeof id === 'string' && id.trim() && !NON_TEXT_MODEL_RE.test(id));
}

export async function fetchAvailableModels(providerId, apiKey) {
  const key = (apiKey || '').trim();
  if (!key && providerId !== 'openrouter') {
    throw new Error(`Enter your ${providerId.toUpperCase()} API key first to fetch live models.`);
  }

  if (providerId === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
    const res = await fetch(url);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    const list = filterTextModels(
      (data.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''))
        .filter((id) => /^(gemini-|gemma-)/i.test(id))
    );
    return list.length ? list : AI_PROVIDERS.find((p) => p.id === 'gemini').models;
  }

  const endpointMap = {
    groq: 'https://api.groq.com/openai/v1/models',
    openai: 'https://api.openai.com/v1/models',
    openrouter: 'https://openrouter.ai/api/v1/models',
  };
  const endpoint = endpointMap[providerId];
  if (!endpoint) throw new Error(`Unsupported provider: ${providerId}`);

  const headers = key ? { Authorization: `Bearer ${key}` } : {};
  const res = await fetch(endpoint, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `${providerId.toUpperCase()} HTTP ${res.status}`);

  let ids = filterTextModels((data.data || []).map((m) => m.id).filter(Boolean));
  if (providerId === 'openai') {
    ids = ids.filter((id) => /^(gpt-4|gpt-3\.5|o1|o3|o4)/.test(id));
  } else if (providerId === 'openrouter') {
    ids = ids.slice(0, 60);
  }
  ids.sort();
  return ids.length ? ids : AI_PROVIDERS.find((p) => p.id === providerId).models;
}

export function pickBestCostModel(providerId, availableModels = [], difficulty = 'Medium') {
  const defaults = AI_PROVIDERS.find((p) => p.id === providerId)?.models || [];
  const filtered = filterTextModels(availableModels);
  const list = filtered.length ? filtered : defaults;

  const isComplex = difficulty === 'Hard' || difficulty === 'Very Difficult';

  const preferenceOrder = {
    gemini: isComplex
      ? ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-2.5-pro', 'gemini-1.5-pro']
      : ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-flash'],
    groq: isComplex
      ? ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768']
      : ['llama-3.1-8b-instant', 'gemma2-9b-it', 'llama-3.3-70b-versatile'],
    openai: isComplex
      ? ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o']
      : ['gpt-4.1-nano', 'gpt-4o-mini', 'gpt-4.1-mini'],
    openrouter: isComplex
      ? ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.0-flash-exp:free', 'openai/gpt-4o-mini']
      : ['google/gemini-2.0-flash-exp:free', 'meta-llama/llama-3.3-70b-instruct:free', 'openai/gpt-4o-mini'],
  }[providerId] || [];

  for (const preferred of preferenceOrder) {
    const exact = list.find((m) => m === preferred);
    if (exact) return exact;
    const prefix = list.find((m) => m.startsWith(preferred) && !/-(tts|audio|image)/i.test(m));
    if (prefix) return prefix;
  }

  const lowCost = list.find((m) => /(:free|lite|mini|flash|8b|instant)/i.test(m));
  return lowCost || list[0] || '';
}

async function callProviderRaw(providerId, apiKey, model, prompt, { maxTokens = 2200, expectJson = false } = {}) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error(`Please enter an API key for ${providerId.toUpperCase()}.`);

  if (providerId === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const generationConfig = {
      temperature: 0.6,
      maxOutputTokens: maxTokens,
    };
    if (expectJson) {
      generationConfig.responseMimeType = 'application/json';
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    }
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  const endpointMap = {
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
  };
  const endpoint = endpointMap[providerId];
  if (!endpoint) throw new Error(`Unsupported provider: ${providerId}`);

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${key}`,
  };
  if (providerId === 'openrouter') {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'https://gktest.io';
    headers['X-Title'] = 'GK India Academy';
  }

  const body = {
    model,
    messages: [
      {
        role: 'system',
        content: expectJson
          ? 'You are a strict JSON API. Output only valid RFC 8259 JSON with properly escaped quotes. No markdown.'
          : 'Reply concisely.',
      },
      { role: 'user', content: prompt },
    ],
    temperature: 0.6,
    max_tokens: maxTokens,
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `${providerId.toUpperCase()} HTTP ${res.status}`);
  }
  return data?.choices?.[0]?.message?.content || '';
}

export async function testProviderConnection(providerId, apiKey, model) {
  const started = Date.now();
  const text = await callProviderRaw(providerId, apiKey, model, 'Reply with: OK', {
    maxTokens: 20,
    expectJson: false,
  });
  const latencyMs = Date.now() - started;
  return {
    ok: true,
    latencyMs,
    reply: text.trim().slice(0, 60) || 'OK',
  };
}

function tryParseJson(candidate) {
  const noTrailingCommas = candidate.replace(/,\s*([}\]])/g, '$1');
  return JSON.parse(noTrailingCommas);
}

// Extract individual JSON objects when an LLM returns slightly malformed wrapper array
function recoverObjectsFromMalformedJson(text) {
  const objects = [];
  let depth = 0;
  let inStr = false;
  let escape = false;
  let objStart = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      if (depth === 0) objStart = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && objStart !== -1) {
        const chunk = text.slice(objStart, i + 1);
        try {
          const parsed = tryParseJson(chunk);
          if (parsed && parsed.question) objects.push(parsed);
        } catch (_) {}
        objStart = -1;
      }
    }
  }
  return objects;
}

function extractJsonArray(rawText) {
  const cleaned = String(rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .replace(/[\u201C\u201D]/g, "'")
    .trim();

  // Handle `{ "questions": [...] }` or direct `[...]`
  const startArr = cleaned.indexOf('[');
  const endArr = cleaned.lastIndexOf(']');
  if (startArr !== -1 && endArr > startArr) {
    const slice = cleaned.slice(startArr, endArr + 1);
    try {
      const parsed = tryParseJson(slice);
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
  }

  // Try whole cleaned text (e.g. object wrapper)
  try {
    const whole = tryParseJson(cleaned);
    if (Array.isArray(whole)) return whole;
    if (whole && Array.isArray(whole.questions)) return whole.questions;
  } catch (_) {}

  // Fallback recovery: extract valid individual question objects
  const recovered = recoverObjectsFromMalformedJson(cleaned);
  if (recovered.length > 0) return recovered;

  throw new Error('Could not parse AI JSON output cleanly. Please try again.');
}

function normalizeStem(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function generateGKQuestions({
  providerId,
  apiKey,
  model,
  mainCategory,
  subCategory,
  difficulty,
  ageGroup,
  educationLevel,
  count = 5,
  customFocus = '',
  existingQuestions = [],
}) {
  const safeCount = Math.min(15, Math.max(1, Number(count) || 5));

  const isDefaultCat = !mainCategory || mainCategory === GEN_DEFAULTS.MAIN_CATEGORY;
  const isDefaultSub = !subCategory || subCategory === GEN_DEFAULTS.SUB_CATEGORY;
  const isDefaultDiff = !difficulty || difficulty === GEN_DEFAULTS.DIFFICULTY;
  const isDefaultAge = !ageGroup || ageGroup === GEN_DEFAULTS.AGE_GROUP;
  const isDefaultEdu = !educationLevel || educationLevel === GEN_DEFAULTS.EDUCATION_LEVEL;

  // Compact list of existing stems so AI avoids regenerating duplicates
  const recentStems = existingQuestions
    .slice(0, 30)
    .map((q) => q.question.replace(/\s+/g, ' ').slice(0, 65))
    .join('; ');

  const topicInstruction = isDefaultCat
    ? `Mixed varied GK categories (${MAIN_CATEGORIES.join(', ')})`
    : `${mainCategory}${isDefaultSub ? ` (mixed topics in ${mainCategory})` : ` -> ${subCategory}`}`;

  const prompt = `Generate ${safeCount} unique accurate MCQs as a valid JSON array.
Category: ${topicInstruction}
Difficulty: ${isDefaultDiff ? 'Mix of Simple, Medium, Hard' : difficulty}
Age Group: ${isDefaultAge ? 'General learners & aspirants' : ageGroup}
Education Level: ${isDefaultEdu ? 'Mixed School to Graduate/Competitive' : educationLevel}${customFocus.trim() ? `\nExtra Note: ${customFocus.trim()}` : ''}${recentStems ? `\nDO NOT repeat or paraphrase any of these existing questions: ${recentStems}` : ''}

Return strictly a JSON array matching this schema (use single quotes inside text if needed, never unescaped double quotes):
[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"1 short sentence","exam":"tag","mainCategory":"${isDefaultCat ? 'Science' : mainCategory}","subCategory":"${isDefaultSub ? 'Physics' : subCategory}","difficulty":"${isDefaultDiff ? 'Medium' : difficulty}"}]`;

  const raw = await callProviderRaw(providerId, apiKey, model, prompt, {
    maxTokens: Math.max(1800, safeCount * 380),
    expectJson: true,
  });

  const parsed = extractJsonArray(raw);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('No questions were returned by the AI.');
  }

  const existingSet = new Set(existingQuestions.map((q) => normalizeStem(q.question)));
  const seenInBatch = new Set();

  const cleaned = [];
  for (let idx = 0; idx < parsed.length; idx++) {
    const item = parsed[idx];
    if (!item || typeof item.question !== 'string' || !Array.isArray(item.options) || item.options.length !== 4) {
      continue;
    }
    const norm = normalizeStem(item.question);
    if (!norm || existingSet.has(norm) || seenInBatch.has(norm)) {
      continue; // Skip duplicate of already generated or current batch questions
    }
    seenInBatch.add(norm);

    const resolvedMain = !isDefaultCat
      ? mainCategory
      : MAIN_CATEGORIES.includes(item.mainCategory)
        ? item.mainCategory
        : 'General Knowledge';

    const validSubs = CATEGORY_TREE[resolvedMain] || [];
    const resolvedSub = !isDefaultSub
      ? subCategory
      : validSubs.includes(item.subCategory)
        ? item.subCategory
        : item.subCategory || validSubs[0] || resolvedMain;

    const resolvedDiff = !isDefaultDiff
      ? difficulty
      : DIFFICULTY_LEVELS.includes(item.difficulty)
        ? item.difficulty
        : 'Medium';

    cleaned.push({
      tempId: `ai-${Date.now()}-${idx}`,
      mainCategory: resolvedMain,
      subCategory: resolvedSub,
      subject: resolvedSub,
      difficulty: resolvedDiff,
      ageGroup: isDefaultAge ? 'All Ages' : ageGroup,
      educationLevel: isDefaultEdu ? 'All Levels' : educationLevel,
      exam: String(item.exam || `${resolvedSub}`).slice(0, 60),
      question: item.question.trim(),
      options: item.options.map((o) => String(o).trim()),
      correctIndex: Math.min(3, Math.max(0, Number(item.correctIndex) || 0)),
      explanation: String(item.explanation || 'AI-verified GK India Academy answer.').trim(),
      generatedBy: providerId,
      modelUsed: model,
    });
  }

  if (cleaned.length === 0) {
    throw new Error('All generated questions matched existing questions or were invalid. Please click Generate again.');
  }

  return cleaned;
}
