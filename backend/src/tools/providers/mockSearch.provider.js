/**
 * Development-only mock search adapter used when TAVILY_API_KEY is not configured.
 * Clearly marks all responses with provider="mock" and isMock=true and never
 * fabricates live scholarship URLs or citations.
 */
export async function searchWithMock({ query }) {
  return {
    status: 'empty',
    provider: 'mock',
    isMock: true,
    query,
    results: [],
    error: 'TAVILY_API_KEY is not configured; mock search adapter returned no external web results. Relying on internal ScholarshipKB and uploaded documents.'
  };
}
