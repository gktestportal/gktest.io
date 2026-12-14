export const AI_PROVIDERS = [
  {
    id: 'groq',
    name: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
    keyPlaceholder: 'gsk_...',
    docsHint: 'console.groq.com',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    defaultModel: 'gemini-2.0-flash',
    models: ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'],
    keyPlaceholder: 'AIza...',
    docsHint: 'aistudio.google.com',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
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

async function callProviderRaw(providerId, apiKey, model, prompt, maxTokens = 1600) {
  const key = (apiKey || '').trim();
  if (!key) throw new Error(`Please enter an API key for ${providerId.toUpperCase()}.`);

  if (providerId === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens },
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
        { role: 'system', content: 'You are an expert Indian competitive exam and GK question writer. Follow formatting instructions strictly.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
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
    'Reply with exactly two words: CONNECTION OK',
    40
  );
  const latencyMs = Date.now() - started;
  return {
    ok: true,
    latencyMs,
    reply: text.trim().slice(0, 80) || 'OK',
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
  const prompt = `Generate ${safeCount} accurate, high-quality Multiple Choice Questions (MCQs) in JSON array format.

Target Parameters:
- Main Category: ${mainCategory}
- Sub-Category / Topic: ${subCategory}
- Difficulty Level: ${difficulty}
- Target Age Group: ${ageGroup}
- Education / Academic Level: ${educationLevel}
${customFocus.trim() ? `- Additional Focus / Instructions: ${customFocus.trim()}` : ''}

Return ONLY a valid JSON array (no markdown, no extra commentary) where each item has:
{
  "question": "Clear, unambiguous question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Concise 1-2 sentence explanation of why the answer is correct",
  "exam": "Relevant exam or level tag (e.g. UPSC / Engineering / School / SSC)"
}

Rules:
- Exactly 4 distinct options per question.
- "correctIndex" must be an integer 0, 1, 2, or 3.
- Match the cognitive depth to "${difficulty}" difficulty, "${ageGroup}" age group, and "${educationLevel}" education level.`;

  const raw = await callProviderRaw(providerId, apiKey, model, prompt, 3000);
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
    }));
}
