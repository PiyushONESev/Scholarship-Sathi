import { webSearchTool } from '../../tools/webSearch.tool.js';
import { recordTrace } from '../../services/trace.service.js';

export async function webResearchNode(state) {
  const start = Date.now();
  await recordTrace({
    sessionId: state.sessionId,
    userId: state.userId,
    runId: state.runId,
    agentName: 'WebResearch',
    eventType: 'AGENT_STARTED',
    status: 'running'
  });

  const subQuestions = (state.researchPlan?.subQuestions || []).filter(
    (sq) => sq.enabled !== false && (sq.sourceTargets || []).includes('web')
  );

  const webFindings = [];
  const citations = [];
  const errors = [];
  const unanswered = [];

  try {
    let sourceCounter = 1;
    for (const sq of subQuestions) {
      for (const query of sq.searchQueries || []) {
        const toolStart = Date.now();
        await recordTrace({
          sessionId: state.sessionId,
          userId: state.userId,
          runId: state.runId,
          agentName: 'WebResearch',
          eventType: 'TOOL_CALLED',
          status: 'running',
          toolName: 'web_search',
          toolInput: { query, subQuestionId: sq.id }
        });

        const res = await webSearchTool({ query, maxResults: 4 });
        await recordTrace({
          sessionId: state.sessionId,
          userId: state.userId,
          runId: state.runId,
          agentName: 'WebResearch',
          eventType: 'TOOL_RESULT',
          status: res.status,
          toolName: 'web_search',
          toolInput: { query },
          toolOutputSummary: {
            provider: res.provider,
            isMock: res.isMock,
            resultCount: res.results.length,
            topTitles: res.results.slice(0, 3).map((r) => r.title)
          },
          errorMessage: res.error,
          durationMs: Date.now() - toolStart
        });

        if (res.status === 'error') {
          errors.push({
            agent: 'WebResearch',
            message: res.error || 'Web search error',
            recoverable: true,
            timestamp: new Date()
          });
        } else if (res.results.length === 0) {
          unanswered.push(`No external web results found for: ${sq.question}`);
        } else {
          for (const item of res.results) {
            const sourceId = `W${sourceCounter++}`;
            citations.push({
              sourceId,
              sourceType: 'web',
              title: item.title,
              url: item.url,
              documentId: null,
              chunkIndex: null,
              snippet: item.snippet,
              isMock: Boolean(res.isMock),
              retrievedAt: new Date()
            });
            webFindings.push({
              findingId: `wf-${sourceId}`,
              subQuestionId: sq.id,
              scholarshipName: item.title,
              claim: item.snippet,
              sourceId
            });
          }
        }
      }
    }

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'WebResearch',
      eventType: 'AGENT_COMPLETED',
      status: errors.length > 0 && webFindings.length === 0 ? 'error' : 'success',
      toolOutputSummary: { findingsCount: webFindings.length, citationsCount: citations.length },
      durationMs: Date.now() - start
    });

    return { webFindings, citations, errors, unansweredQuestions: unanswered };
  } catch (err) {
    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'WebResearch',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: err.message,
      durationMs: Date.now() - start
    });
    return {
      errors: [{ agent: 'WebResearch', message: err.message, recoverable: true, timestamp: new Date() }]
    };
  }
}
