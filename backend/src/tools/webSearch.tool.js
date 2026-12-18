import { z } from 'zod';
import { env } from '../config/env.js';
import { searchWithTavily } from './providers/tavilySearch.provider.js';
import { searchWithMock } from './providers/mockSearch.provider.js';

const webSearchInputSchema = z.object({
  query: z.string().trim().min(3).max(300),
  maxResults: z.number().int().min(1).max(8).default(5),
  includeDomains: z.array(z.string()).optional().default([])
});

/**
 * Modular Web Search Tool facade.
 * Selects Tavily when TAVILY_API_KEY is present, otherwise uses the clearly labelled mock adapter.
 */
export async function webSearchTool(rawInput) {
  const parsed = webSearchInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      status: 'error',
      provider: env.TAVILY_API_KEY ? 'tavily' : 'mock',
      isMock: !env.TAVILY_API_KEY,
      query: String(rawInput?.query || ''),
      results: [],
      error: 'Invalid web search input parameters'
    };
  }

  const input = parsed.data;
  const hasTavilyKey = Boolean(env.TAVILY_API_KEY && env.TAVILY_API_KEY.trim().length > 0);

  try {
    if (hasTavilyKey) {
      return await searchWithTavily(input);
    }
    return await searchWithMock(input);
  } catch (err) {
    return {
      status: 'error',
      provider: hasTavilyKey ? 'tavily' : 'mock',
      isMock: !hasTavilyKey,
      query: input.query,
      results: [],
      error: err.message || 'Web search failed'
    };
  }
}
