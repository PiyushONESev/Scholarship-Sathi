import { z } from 'zod';
import { generateStructuredJSON, isGeminiConfigured } from '../../services/llm.service.js';
import { recordTrace } from '../../services/trace.service.js';
import { researchPlanSchema } from '../../validators/research.validator.js';

const SYSTEM_PROMPT = `You are the Research Planner Agent for ScholarshipSaathi.
Break the student's scholarship question and optional profile into 2 to 5 focused, non-overlapping sub-questions.
Each sub-question must specify sourceTargets (subset of ["web", "documents"]) and 1 to 3 concrete searchQueries.
Never invent scholarship facts or eligibility guarantees.`;

export async function plannerNode(state) {
  const start = Date.now();
  await recordTrace({
    sessionId: state.sessionId,
    userId: state.userId,
    runId: state.runId,
    agentName: 'ResearchPlanner',
    eventType: 'AGENT_STARTED',
    status: 'running'
  });

  try {
    let plan;
    if (isGeminiConfigured()) {
      const userPrompt = JSON.stringify({
        question: state.originalQuestion,
        userProfile: state.userProfile,
        hasUploadedDocuments: (state.documentIds || []).length > 0
      });

      plan = await generateStructuredJSON({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        zodSchema: researchPlanSchema
      });
    } else {
      // Deterministic structural decomposition when GEMINI_API_KEY is not yet set in dev
      const baseQuery = state.originalQuestion.slice(0, 120);
      plan = {
        objective: `Investigate scholarships matching: ${baseQuery}`,
        subQuestions: [
          {
            id: 'sq-1',
            question: `Which scholarships match the core criteria in: "${baseQuery}"?`,
            sourceTargets: ['web', 'documents'],
            searchQueries: [baseQuery],
            enabled: true
          },
          {
            id: 'sq-2',
            question: 'What are the exact eligibility rules, deadlines, and required documents?',
            sourceTargets: ['web', 'documents'],
            searchQueries: [`${baseQuery} eligibility deadline`],
            enabled: true
          }
        ]
      };
    }

    // Ensure unique IDs
    plan.subQuestions = plan.subQuestions.map((sq, idx) => ({
      ...sq,
      id: sq.id || `sq-${idx + 1}`,
      enabled: sq.enabled !== false
    }));

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'ResearchPlanner',
      eventType: 'AGENT_COMPLETED',
      status: 'success',
      toolOutputSummary: { subQuestionCount: plan.subQuestions.length },
      durationMs: Date.now() - start
    });

    return { researchPlan: plan };
  } catch (err) {
    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'ResearchPlanner',
      eventType: 'AGENT_FAILED',
      status: 'error',
      errorMessage: err.message,
      durationMs: Date.now() - start
    });
    throw err;
  }
}
