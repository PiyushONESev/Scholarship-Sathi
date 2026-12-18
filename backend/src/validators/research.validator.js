import { z } from 'zod';

export const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Invalid sessionId')
});

export const subQuestionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  question: z.string().trim().min(5).max(500),
  sourceTargets: z.array(z.enum(['web', 'documents'])).min(1),
  searchQueries: z.array(z.string().trim().min(2).max(200)).min(1).max(5),
  enabled: z.boolean().default(true)
});

export const researchPlanSchema = z.object({
  objective: z.string().trim().min(5).max(500),
  subQuestions: z.array(subQuestionSchema).min(1).max(10)
});

export const createPlanSchema = z.object({
  question: z.string().trim().min(10, 'Question must be at least 10 characters').max(1500),
  documentIds: z.array(z.string().uuid('Invalid documentId')).max(10).optional().default([]),
  profileOverride: z
    .object({
      educationLevel: z.string().trim().max(80).nullable().optional(),
      country: z.string().trim().max(80).nullable().optional(),
      fieldOfStudy: z.string().trim().max(120).nullable().optional(),
      gpaOrPercentage: z.string().trim().max(40).nullable().optional(),
      targetYear: z.coerce.number().int().min(2024).max(2035).nullable().optional()
    })
    .optional()
});

export const updatePlanSchema = z.object({
  objective: z.string().trim().min(5).max(500),
  subQuestions: z.array(subQuestionSchema).min(1).max(10),
  approve: z.boolean().optional().default(false)
});

export const approvePlanSchema = z
  .object({
    approved: z.boolean().optional().default(true)
  })
  .optional()
  .default({ approved: true });

export const executeResearchSchema = z
  .object({
    documentIds: z.array(z.string().uuid('Invalid documentId')).max(10).optional()
  })
  .optional()
  .default({});

export const followUpSchema = z.object({
  question: z.string().trim().min(5, 'Follow-up question must be at least 5 characters').max(1000)
});

export const listSessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z
    .enum(['PLAN_READY', 'PLAN_APPROVED', 'RUNNING', 'COMPLETED', 'PARTIAL_FAILURE', 'FAILED'])
    .optional()
});

export const listTracesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  runId: z.string().trim().max(100).optional()
});

// Structured Research Report & Agent Trace Zod schemas (shared by agents & validators)

export const reportScholarshipSchema = z.object({
  name: z.string().min(1),
  awardSummary: z.string().default(''),
  deadline: z.string().nullable().default(null),

  eligibilityAssessment: z.object({
    status: z
      .enum([
        'likely_eligible',
        'partially_matches',
        'insufficient_info',
        'ineligible_indicator'
      ])
      .default('insufficient_info'),
    notes: z.string().default('')
  }),

  confidence: z.enum(['high', 'medium', 'low']).default('low'),
  citations: z.array(z.string()).default([]),

  sourceType: z
    .enum(['official_portal', 'scheme_guideline', 'other', 'unknown'])
    .default('unknown'),

  verificationStatus: z
    .enum(['verified', 'partially_verified', 'unverified'])
    .default('unverified'),

  currentCycleStatus: z
    .enum(['open', 'closed', 'upcoming', 'unknown'])
    .default('unknown'),

  lastVerifiedAt: z.string().nullable().default(null)
});


export const conflictItemSchema = z.object({
  conflictId: z.string().min(1),
  scholarshipName: z.string().min(1),
  field: z.string().min(1),
  description: z.string().min(1),
  positions: z
    .array(
      z.object({
        value: z.string(),
        sourceId: z.string(),
        sourceLabel: z.string()
      })
    )
    .default([]),
  resolutionNote: z.string().default('')
});

export const structuredReportSchema = z.object({
  title: z.string().min(1),
  executiveSummary: z.string().min(1),
  scholarships: z.array(reportScholarshipSchema).default([]),
  conflictsSection: z.array(conflictItemSchema).default([]),
  unansweredQuestions: z.array(z.string()).default([]),
  warnings: z.array(z.string()).default([]),
  disclaimer: z
    .string()
    .default(
      'ScholarshipSaathi provides research assistance only and does not guarantee eligibility or scholarship award. Always verify details on official provider portals.'
    )
});

export const agentTraceEventSchema = z.object({
  sessionId: z.string(),
  runId: z.string(),
  agentName: z.enum(['ResearchPlanner', 'WebResearch', 'DocumentResearch', 'Verification', 'Report', 'System']),
  eventType: z.enum(['AGENT_STARTED', 'TOOL_CALLED', 'TOOL_RESULT', 'AGENT_COMPLETED', 'AGENT_FAILED']),
  status: z.enum(['running', 'success', 'empty', 'error']),
  toolName: z.string().nullable().default(null),
  toolInput: z.unknown().nullable().default(null),
  toolOutputSummary: z.unknown().nullable().default(null),
  errorMessage: z.string().nullable().default(null),
  durationMs: z.number().nullable().default(null)
});
