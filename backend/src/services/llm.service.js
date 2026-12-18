import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

let client = null;

function getClient() {
  if (!env.GEMINI_API_KEY) {
    return null;
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return client;
}

export function isGeminiConfigured() {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0);
}

/**
 * Generates structured JSON using Gemini and validates it with a Zod schema.
 */
export async function generateStructuredJSON({ systemPrompt, userPrompt, zodSchema, signal }) {
  const ai = getClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the backend.');
  }

  const prompt = `${systemPrompt}\n\nRespond ONLY with valid JSON. Do not include markdown fences or commentary.\n\n${userPrompt}`;

  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.2,
      abortSignal: signal
    }
  });

  const rawText = response.text || '';
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsedJson = JSON.parse(cleaned);
  const validated = zodSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(`LLM output failed schema validation: ${validated.error.message}`);
  }
  return validated.data;
}
