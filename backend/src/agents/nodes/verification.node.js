import { z } from 'zod';
import { generateStructuredJSON, isGeminiConfigured } from '../../services/llm.service.js';
import { recordTrace } from '../../services/trace.service.js';
import { conflictItemSchema } from '../../validators/research.validator.js';

const verificationOutputSchema = z.object({
  verifiedFindings: z.array(
    z.object({
      findingId: z.string(),
      scholarshipName: z.string(),
      verifiedClaims: z.array(z.string()),
      eligibilityAssessment: z.object({
        status: z.enum(['likely_eligible', 'partially_matches', 'insufficient_info', 'ineligible_indicator']),
        notes: z.string()
      }),
      confidence: z.enum(['high', 'medium', 'low']),
      citations: z.array(z.string())
    })
  ),
  conflicts: z.array(conflictItemSchema),
  unansweredQuestions: z.array(z.string())
});

const SYSTEM_PROMPT = `You are the Verification Agent for ScholarshipSaathi.
Cross-check webFindings and docFindings against the userProfile.
Rules:
1. Only cite sourceIds that exist in the provided findings. Never invent URLs or facts.
2. Never guarantee eligibility; use cautious assessment statuses and explain gaps.
3. If two sources disagree on deadline, award amount, or eligibility, record an entry in conflicts[].
4. List gaps in unansweredQuestions[].`;

export async function verificationNode(state) {
  const start = Date.now();
  await recordTrace({
    sessionId: state.sessionId,
    userId: state.userId,
    runId: state.runId,
    agentName: 'Verification',
    eventType: 'AGENT_STARTED',
    status: 'running'
  });

  const validSourceIds = new Set((state.citations || []).map((c) => c.sourceId));
  const allFindings = [...(state.webFindings || []), ...(state.docFindings || [])];

  try {
    let result;
    if (allFindings.length === 0) {
      result = {
        verifiedFindings: [],
        conflicts: [],
        unansweredQuestions: ['No scholarship findings were retrieved from web or document sources.']
      };
    } else if (isGeminiConfigured()) {
      const userPrompt = JSON.stringify({
        question: state.followUpQuestion || state.originalQuestion,
        userProfile: state.userProfile,
        webFindings: state.webFindings,
        docFindings: state.docFindings
      });

      result = await generateStructuredJSON({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        zodSchema: verificationOutputSchema
      });

      // Programmatic citation integrity check: strip any fabricated sourceId
      result.verifiedFindings = result.verifiedFindings.map((vf) => ({
        ...vf,
        citations: vf.citations.filter((id) => validSourceIds.has(id))
      }));
    } else {
      result = {
        verifiedFindings: allFindings.map((f) => ({
          findingId: f.findingId,
          scholarshipName: f.scholarshipName,
          verifiedClaims: [f.claim],
          eligibilityAssessment: {
            status: 'insufficient_info',
            notes: 'Verify full eligibility criteria on the official scholarship source.'
          },
          confidence: 'medium',
          citations: validSourceIds.has(f.sourceId) ? [f.sourceId] : []
        })),
        conflicts: [],
        unansweredQuestions: []
      };
    }

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'Verification',
      eventType: 'AGENT_COMPLETED',
      status: 'success',
      toolOutputSummary: {
        verifiedCount: result.verifiedFindings.length,
        conflictsCount: result.conflicts.length
      },
      durationMs: Date.now() - start
    });

    return {
      verifiedFindings: result.verifiedFindings,
      conflicts: result.conflicts,
      unansweredQuestions: result.unansweredQuestions
    };
  } catch (err) {
    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'Verification',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: err.message,
      durationMs: Date.now() - start
    });
    return {
      verifiedFindings: [],
      conflicts: [],
      errors: [{ agent: 'Verification', message: err.message, recoverable: true, timestamp: new Date() }]
    };
  }
}
