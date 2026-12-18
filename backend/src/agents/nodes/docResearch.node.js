import { docRetrievalTool } from '../../tools/docRetrieval.tool.js';
import { recordTrace } from '../../services/trace.service.js';

export async function docResearchNode(state) {
  const start = Date.now();
  await recordTrace({
    sessionId: state.sessionId,
    userId: state.userId,
    runId: state.runId,
    agentName: 'DocumentResearch',
    eventType: 'AGENT_STARTED',
    status: 'running'
  });

  const subQuestions = (state.researchPlan?.subQuestions || []).filter(
    (sq) => sq.enabled !== false && (sq.sourceTargets || []).includes('documents')
  );

  const docFindings = [];
  const citations = [];
  const errors = [];
  const unanswered = [];

  try {
    let sourceCounter = 1;
    for (const sq of subQuestions) {
      const query = (sq.searchQueries && sq.searchQueries[0]) || sq.question;
      const toolStart = Date.now();

      await recordTrace({
        sessionId: state.sessionId,
        userId: state.userId,
        runId: state.runId,
        agentName: 'DocumentResearch',
        eventType: 'TOOL_CALLED',
        status: 'running',
        toolName: 'doc_retrieval',
        toolInput: { query, documentCount: (state.documentIds || []).length }
      });

      const res = await docRetrievalTool({
        query,
        userId: state.userId,
        documentIds: state.documentIds || [],
        topK: 5
      });

      await recordTrace({
        sessionId: state.sessionId,
        userId: state.userId,
        runId: state.runId,
        agentName: 'DocumentResearch',
        eventType: 'TOOL_RESULT',
        status: res.status,
        toolName: 'doc_retrieval',
        toolInput: { query },
        toolOutputSummary: {
          resultCount: res.results.length,
          topTitles: res.results.slice(0, 3).map((r) => r.title)
        },
        errorMessage: res.error,
        durationMs: Date.now() - toolStart
      });

      if (res.status === 'error') {
        errors.push({
          agent: 'DocumentResearch',
          message: res.error || 'Document retrieval error',
          recoverable: true,
          timestamp: new Date()
        });
      } else if (res.results.length === 0) {
        unanswered.push(`No matching internal KB or uploaded document passages for: ${sq.question}`);
      } else {
        for (const item of res.results) {
          const sourceId = `D${sourceCounter++}`;
          citations.push({
            sourceId,
            sourceType: item.sourceType,
            title: item.title,
            url: item.officialUrl || null,
            documentId: item.documentId,
            chunkIndex: item.chunkIndex,
            snippet: item.excerpt,
            isMock: false,
            retrievedAt: new Date()
          });
          docFindings.push({
            findingId: `df-${sourceId}`,
            subQuestionId: sq.id,
            scholarshipName: item.title,
            claim: item.excerpt,
            sourceId
          });
        }
      }
    }

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'DocumentResearch',
      eventType: 'AGENT_COMPLETED',
      status: errors.length > 0 && docFindings.length === 0 ? 'error' : 'success',
      toolOutputSummary: { findingsCount: docFindings.length, citationsCount: citations.length },
      durationMs: Date.now() - start
    });

    return { docFindings, citations, errors, unansweredQuestions: unanswered };
  } catch (err) {
    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'DocumentResearch',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: err.message,
      durationMs: Date.now() - start
    });
    return {
      errors: [{ agent: 'DocumentResearch', message: err.message, recoverable: true, timestamp: new Date() }]
    };
  }
}
