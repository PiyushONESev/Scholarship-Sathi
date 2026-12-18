import { env } from '../../config/env.js';

export async function searchWithTavily({ query, maxResults = 5, includeDomains = [] }) {
  const payload = {
    api_key: env.TAVILY_API_KEY,
    query,
    search_depth: 'basic',
    max_results: maxResults,
    include_answer: false
  };

  if (includeDomains.length > 0) {
    payload.include_domains = includeDomains;
  }

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Tavily API error (${response.status}): ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  const results = (data.results || []).map((item) => ({
    title: item.title || 'Untitled Web Result',
    url: item.url,
    snippet: (item.content || '').slice(0, 500),
    publishedDate: item.published_date || null
  }));

  return {
    status: results.length > 0 ? 'success' : 'empty',
    provider: 'tavily',
    isMock: false,
    query,
    results,
    error: null
  };
}
