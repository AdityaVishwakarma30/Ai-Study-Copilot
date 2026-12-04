const { GoogleGenAI } = require('@google/genai');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

let cachedClient = null;
let cachedKey = null;

function getGenAIClient() {
  if (!env.geminiApiKey || !env.geminiApiKey.trim()) {
    throw new ApiError(
      503,
      'Gemini API key is not configured. Add GEMINI_API_KEY to server/.env and restart the backend.'
    );
  }

  if (!cachedClient || cachedKey !== env.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: env.geminiApiKey.trim() });
    cachedKey = env.geminiApiKey;
  }

  return cachedClient;
}

function mapGeminiError(err) {
  if (err instanceof ApiError) return err;

  const status = err?.status || err?.code;
  const msg = String(err?.message || '');

  if (status === 429 || /rate limit|quota|resource_exhausted/i.test(msg)) {
    return new ApiError(429, 'AI rate limit reached. Please wait a moment and try again.');
  }

  if (status === 401 || status === 403 || /api[_ ]?key|permission|unauthorized/i.test(msg)) {
    return new ApiError(502, 'AI API key was rejected. Please verify your key in server/.env.');
  }

  if (/fetch|network|enotfound|etimedout|econnreset/i.test(msg)) {
    return new ApiError(503, 'Network error while contacting AI provider. Please retry.');
  }

  return new ApiError(502, `AI generation failed: ${msg || 'Unexpected AI API error.'}`);
}

function parseJsonResponse(rawText) {
  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    throw new ApiError(502, 'AI returned an empty response. Please retry.');
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new ApiError(502, 'AI returned invalid JSON output. Please retry.');
  }
}

async function generateWithGroq({ prompt, systemInstruction, temperature = 0.4 }) {
  if (!env.groqApiKey || !env.groqApiKey.trim()) {
    throw new ApiError(
      503,
      'Groq API key is not configured. Add GROQ_API_KEY to server/.env and restart the backend.'
    );
  }

  const payload = {
    model: env.groqModel,
    temperature,
    max_completion_tokens: 1400,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `${systemInstruction || 'You are a helpful academic AI.'} Always reply with valid JSON only.`,
      },
      { role: 'user', content: prompt },
    ],
  };

  if (/gpt-oss/i.test(env.groqModel)) {
    payload.reasoning_effort = 'low';
  }

  let res;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.groqApiKey.trim()}`,
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      throw mapGeminiError(err);
    }

    if (res.status === 429 && attempt === 0) {
      const retrySec = Math.min(Number(res.headers.get('retry-after')) || 3, 5);
      await new Promise((r) => setTimeout(r, retrySec * 1000));
      continue;
    }
    break;
  }

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw mapGeminiError({ status: res.status, message: errBody || res.statusText });
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  return parseJsonResponse(text);
}

async function generateStructuredJson({ prompt, systemInstruction, temperature = 0.4 }) {
  const useGroq =
    env.aiProvider === 'groq' || (!env.geminiApiKey && Boolean(env.groqApiKey));

  if (useGroq) {
    return generateWithGroq({ prompt, systemInstruction, temperature });
  }

  const ai = getGenAIClient();
  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
        responseMimeType: 'application/json',
      },
    });

    const text = response?.text;
    return parseJsonResponse(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

async function generateEmbedding(text) {
  const ai = getGenAIClient();
  try {
    const response = await ai.models.embedContent({
      model: env.geminiEmbeddingModel,
      contents: text,
    });
    const values = response?.embeddings?.[0]?.values || response?.embedding?.values;
    return Array.isArray(values) ? values : [];
  } catch (err) {
    throw mapGeminiError(err);
  }
}

module.exports = {
  generateStructuredJson,
  generateEmbedding,
  parseJsonResponse,
  mapGeminiError,
};
