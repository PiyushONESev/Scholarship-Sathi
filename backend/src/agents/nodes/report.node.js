import { generateStructuredJSON, isGeminiConfigured } from '../../services/llm.service.js';
import { recordTrace } from '../../services/trace.service.js';
import { structuredReportSchema } from '../../validators/research.validator.js';

const MANDATORY_DISCLAIMER =
  'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals.';

const SYSTEM_PROMPT = `You are the Report Generation Agent for ScholarshipSaathi.
Synthesize verifiedFindings, conflicts, and unansweredQuestions into a clear, structured scholarship research report.
Rules:
1. Cite only valid sourceIds present in verifiedFindings. Never invent URLs, amounts, deadlines, or citations.
2. Never guarantee eligibility.
3. Surface all conflicts clearly in conflictsSection and all gaps in unansweredQuestions.`;

export async function reportNode(state) {
  const start = Date.now();
  await recordTrace({
    sessionId: state.sessionId,
    userId: state.userId,
    runId: state.runId,
    agentName: 'Report',
    eventType: 'AGENT_STARTED',
    status: 'running'
  });

  const validSourceIds = new Set((state.citations || []).map((c) => c.sourceId));
  const warnings = (state.errors || []).map((e) => `${e.agent}: ${e.message}`);

  try {
    let report;
    if (isGeminiConfigured() && (state.verifiedFindings || []).length > 0) {
      const userPrompt = JSON.stringify({
        question: state.followUpQuestion || state.originalQuestion,
        verifiedFindings: state.verifiedFindings,
        conflicts: state.conflicts,
        unansweredQuestions: state.unansweredQuestions,
        warnings
      });

      report = await generateStructuredJSON({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        zodSchema: structuredReportSchema
      });

      // Enforce citation integrity & mandatory disclaimer
      report.scholarships = report.scholarships.map((s) => ({
        ...s,
        citations: s.citations.filter((id) => validSourceIds.has(id))
      }));
      report.disclaimer = MANDATORY_DISCLAIMER;
    } else {
      report = {
        title: `Research Report: ${state.originalQuestion.slice(0, 80)}`,
        executiveSummary:
          (state.verifiedFindings || []).length > 0
            ? `Retrieved ${state.verifiedFindings.length} grounded scholarship finding(s). Review individual citations and verify eligibility on official portals.`
            : 'No verified scholarship findings were retrieved for this query. Check warnings and unanswered questions below.',
        scholarships: (state.verifiedFindings || []).map((vf) => ({
          name: vf.scholarshipName,
          awardSummary: vf.verifiedClaims[0] || '',
          deadline: null,
          eligibilityAssessment: vf.eligibilityAssessment,
          confidence: vf.confidence,
          citations: vf.citations.filter((id) => validSourceIds.has(id)),
          sourceType: vf.sourceType || 'unknown',
          verificationStatus: vf.verificationStatus || 'unverified',
          currentCycleStatus: vf.currentCycleStatus || 'unknown',
          lastVerifiedAt: vf.lastVerifiedAt || null
})),
        conflictsSection: state.conflicts || [],
        unansweredQuestions: Array.from(new Set(state.unansweredQuestions || [])),
        warnings,
        disclaimer: MANDATORY_DISCLAIMER
      };
    }

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'Report',
      eventType: 'AGENT_COMPLETED',
      status: 'success',
      toolOutputSummary: { scholarshipCount: report.scholarships.length },
      durationMs: Date.now() - start
    });

    return { finalReport: report };
  } catch (err) {
    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'Report',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: err.message,
      durationMs: Date.now() - start
    });
    throw err;
  }
}
