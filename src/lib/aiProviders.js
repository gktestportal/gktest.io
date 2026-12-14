export const AI_PROVIDERS = [
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.1-8b-instant',
    models: ['llama-3.1-8b-instant', 'llama-3.3-70b-versatile', 'mixtral-8x7b-32768'],
    keyPlaceholder: 'gsk_...',
    docsHint: 'console.groq.com',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    models: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash'],
    keyPlaceholder: 'AIza...',
    docsHint: 'aistudio.google.com',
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
    const list = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, ''))
      .filter((id) => !id.includes('embedding') && !id.includes('vision'));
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

  let ids = (data.data || []).map((m) => m.id).filter(Boolean);
  if (providerId === 'openai') {
    ids = ids.filter((id) => /^(gpt-4|gpt-3\.5|o1|o3|o4)/.test(id) && !id.includes('audio') && !id.includes('realtime'));
  } else if (providerId === 'groq') {
    ids = ids.filter((id) => !id.includes('whisper') && !id.includes('guard'));
  } else if (providerId === 'openrouter') {
    ids = ids.slice(0, 60);
  }
  ids.sort();
  return ids.length ? ids : AI_PROVIDERS.find((p) => p.id === providerId).models;
}

export function pickBestCostModel(providerId, availableModels = [], difficulty = 'Medium') {
  const list = availableModels.length
    ? availableModels
    : AI_PROVIDERS.find((p) => p.id === providerId)?.models || [];

  const isComplex = difficulty === 'Hard' || difficulty === 'Very Difficult';

  const preferenceOrder = {
    gemini: isComplex
      ? ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash-lite']
      : ['gemini-2.0-flash-lite', 'gemini-2.0-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-flash'],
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
    const partial = list.find((m) => m.includes(preferred));
    if (partial) return partial;
  }

  // Fallback: prefer any :free, lite, mini, or flash model to keep token costs low
  const lowCost = list.find((m) => /(:free|lite|mini|flash|8b|instant)/i.test(m));
  return lowCost || list[0] || '';
}

async function callProviderRaw(providerId, apiKey, model, prompt, maxTokens = 1400) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error(`Please enter an API key for ${providerId.toUpperCase()}.`);

  if (providerId === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: maxTokens },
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

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'Return only valid compact JSON array of MCQs.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.65,
      max_tokens: maxTokens,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `${providerId.toUpperCase()} HTTP ${res.status}`);
  }
  return data?.choices?.[0]?.message?.content || '';
}

export async function testProviderConnection(providerId, apiKey, model) {
  const started = Date.now();
  const text = await callProviderRaw(
    providerId,
    apiKey,
    model,
    'Reply with: OK',
    20
  );
  const latencyMs = Date.now() - started;
  return {
    ok: true,
    latencyMs,
    reply: text.trim().slice(0, 60) || 'OK',
  };
}

function extractJsonArray(rawText) {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('AI response did not contain a valid JSON array of MCQs.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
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
}) {
  const safeCount = Math.min(15, Math.max(1, Number(count) || 5));
  // Concise prompt to minimize input/output token charges
  const prompt = `Create ${safeCount} accurate MCQs as a JSON array.
Category:${mainCategory}|Sub:${subCategory}|Difficulty:${difficulty}|Age:${ageGroup}|Edu:${educationLevel}${customFocus.trim() ? `|Note:${customFocus.trim()}` : ''}
Schema:[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"1 short sentence","exam":"tag"}]
Rules: 4 options, correctIndex 0-3, no markdown.`;

  const raw = await callProviderRaw(providerId, apiKey, model, prompt, Math.min(2600, safeCount * 240));
  const parsed = extractJsonArray(raw);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('No questions were returned by the AI.');
  }

  return parsed
    .filter((item) => item && typeof item.question === 'string' && Array.isArray(item.options) && item.options.length === 4)
    .map((item, idx) => ({
      tempId: `ai-${Date.now()}-${idx}`,
      mainCategory,
      subCategory,
      subject: subCategory || mainCategory,
      difficulty,
      ageGroup,
      educationLevel,
      exam: (item.exam || `${educationLevel} • ${subCategory}`).slice(0, 60),
      question: item.question.trim(),
      options: item.options.map((o) => String(o).trim()),
      correctIndex: Math.min(3, Math.max(0, Number(item.correctIndex) || 0)),
      explanation: String(item.explanation || 'AI-verified GK India Academy answer.').trim(),
      generatedBy: providerId,
      modelUsed: model,
    }));
}
