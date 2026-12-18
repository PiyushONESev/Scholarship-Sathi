
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

let client = null;

function getClient() {
  if (!env.GEMINI_API_KEY) return null;

  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }

  return client;
}

export function isGeminiConfigured() {
  return Boolean(
    env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0
  );
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Gemini request aborted.'));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new Error('Gemini request aborted.'));
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function generateStructuredJSON({
  systemPrompt,
  userPrompt,
  zodSchema,
  signal
}) {
  const ai = getClient();

  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the backend.');
  }

  const prompt = `${systemPrompt}

Respond ONLY with valid JSON. Do not include markdown fences or commentary.

${userPrompt}`;

  let response;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const controller = new AbortController();
    let timedOut = false;

    const onParentAbort = () => controller.abort();

    signal?.addEventListener('abort', onParentAbort, { once: true });

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 30000);

    try {
      console.log(`Gemini request attempt ${attempt}/3 started.`);

      response = await ai.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          abortSignal: controller.signal
        }
      });

      console.log(`Gemini request attempt ${attempt}/3 succeeded.`);
      break;
    } catch (err) {
      const status = Number(err.status || err.code);
      const retryable =
        timedOut || [429, 500, 502, 503, 504].includes(status);

      console.error(
        `Gemini attempt ${attempt}/3 failed. Status: ${status || 'unknown'}. Timeout: ${timedOut}`
      );

      if (!retryable || attempt === 3 || signal?.aborted) {
        throw err;
      }

      const delay = 1000 * (2 ** (attempt - 1));

      console.log(`Retry ${attempt + 1}/3 in ${delay}ms.`);

      await sleep(delay, signal);
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', onParentAbort);
    }
  }

  const rawText = response.text || '';

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsedJson = JSON.parse(cleaned);
  const validated = zodSchema.safeParse(parsedJson);

  if (!validated.success) {
    throw new Error(
      `LLM output failed schema validation: ${validated.error.message}`
    );
  }

  return validated.data;
}
