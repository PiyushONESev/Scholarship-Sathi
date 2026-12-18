
import { z } from 'zod';
import {
  generateStructuredJSON,
  isGeminiConfigured
} from '../../services/llm.service.js';
import { recordTrace } from '../../services/trace.service.js';
import { conflictItemSchema } from '../../validators/research.validator.js';

const OFFICIAL_DOMAINS = [
  'scholarships.gov.in',
  'aicte.gov.in',
  'education.gov.in',
  'ugc.gov.in',
  'dst.gov.in',
  'online-inspire.gov.in',
  'jntataendowment.org',
  'adityabirlascholars.net',
  'inlaksfoundation.org',
  'chevening.org',
  'britishcouncil.in',
  'study-uk.britishcouncil.org',
  'cscuk.fcdo.gov.uk',
  'educanada.ca'
];

function getSourceType(url) {
  if (!url) return 'unknown';

  try {
    const hostname = new URL(url).hostname.toLowerCase();

    if (
      !OFFICIAL_DOMAINS.some(
        (domain) =>
          hostname === domain || hostname.endsWith(`.${domain}`)
      )
    ) {
      return 'other';
    }

    if (
      url.toLowerCase().includes('guideline') ||
      url.toLowerCase().includes('faq') ||
      url.toLowerCase().endsWith('.pdf')
    ) {
      return 'scheme_guideline';
    }

    return 'official_portal';
  } catch {
    return 'unknown';
  }
}

const verificationOutputSchema = z.object({
  verifiedFindings: z.array(
    z.object({
      findingId: z.string(),
      scholarshipName: z.string(),
      verifiedClaims: z.array(z.string()),
      eligibilityAssessment: z.object({
        status: z.enum([
          'likely_eligible',
          'partially_matches',
          'insufficient_info',
          'ineligible_indicator'
        ]),
        notes: z.string()
      }),
      confidence: z.enum(['high', 'medium', 'low']),
      citations: z.array(z.string()),
      verificationStatus: z.enum([
        'verified',
        'partially_verified',
        'unverified'
      ]),
      currentCycleStatus: z.enum([
        'open',
        'closed',
        'upcoming',
        'unknown'
      ])
    })
  ),
  conflicts: z.array(conflictItemSchema),
  unansweredQuestions: z.array(z.string())
});

const SYSTEM_PROMPT = `You are the Verification Agent for ScholarshipSaathi.

Cross-check findings against the user profile and supplied source evidence.

Rules:
1. Only use facts present in supplied findings.
2. Never invent source IDs, URLs, amounts, deadlines or eligibility criteria.
3. Never guarantee eligibility.
4. Record disagreements about deadlines, awards or eligibility in conflicts.
5. An official website alone does not prove that a scholarship application is open.
6. Set currentCycleStatus to open, closed or upcoming only when the supplied evidence explicitly confirms the current application cycle and its dates or status.
7. If current-cycle evidence is missing, use unknown.
8. Use verified only when the actual scholarship details are supported by the supplied evidence. Otherwise use partially_verified or unverified.
9. List missing information in unansweredQuestions.
10. Treat old guidelines and undated documents cautiously.`;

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

  const citations = state.citations || [];
  const validSourceIds = new Set(citations.map((c) => c.sourceId));

  const citationMap = new Map(
    citations.map((citation) => [citation.sourceId, citation])
  );

  const allFindings = [
    ...(state.webFindings || []),
    ...(state.docFindings || [])
  ];

  try {
    if (allFindings.length === 0) {
      return {
        verifiedFindings: [],
        conflicts: [],
        unansweredQuestions: [
          'No scholarship findings were retrieved.'
        ]
      };
    }

    let result;

    if (isGeminiConfigured()) {
      const userPrompt = JSON.stringify({
        question: state.followUpQuestion || state.originalQuestion,
        userProfile: state.userProfile,
        webFindings: state.webFindings || [],
        docFindings: state.docFindings || [],
        citations: citations.map((c) => ({
          sourceId: c.sourceId,
          title: c.title,
          url: c.url,
          snippet: c.snippet,
          isMock: c.isMock,
          retrievedAt: c.retrievedAt
        }))
      });

      result = await generateStructuredJSON({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        zodSchema: verificationOutputSchema
      });

      result.verifiedFindings = result.verifiedFindings.map((finding) => {
        const validCitations = finding.citations.filter((id) =>
          validSourceIds.has(id)
        );

        const officialCitations = validCitations.filter((id) => {
          const citation = citationMap.get(id);
          return (
            citation &&
            !citation.isMock &&
            ['official_portal', 'scheme_guideline'].includes(
              getSourceType(citation.url)
            )
          );
        });

        const hasOfficialEvidence = officialCitations.length > 0;

        return {
          ...finding,
          citations: validCitations,
          verificationStatus: hasOfficialEvidence
            ? finding.verificationStatus
            : 'unverified',
          currentCycleStatus: hasOfficialEvidence
            ? finding.currentCycleStatus
            : 'unknown',
          confidence: hasOfficialEvidence
            ? finding.confidence
            : 'low'
        };
      });
    } else {
      result = {
        verifiedFindings: allFindings.map((finding) => {
          const citation = citationMap.get(finding.sourceId);
          const sourceType = getSourceType(citation?.url);

          const official =
            !citation?.isMock &&
            ['official_portal', 'scheme_guideline'].includes(sourceType);

          return {
            findingId: finding.findingId,
            scholarshipName: finding.scholarshipName,
            verifiedClaims: [finding.claim],
            eligibilityAssessment: {
              status: 'insufficient_info',
              notes: 'Check the complete eligibility criteria on the official provider portal.'
            },
            confidence: 'low',
            citations: validSourceIds.has(finding.sourceId)
              ? [finding.sourceId]
              : [],
            verificationStatus: official
              ? 'partially_verified'
              : 'unverified',
            currentCycleStatus: 'unknown'
          };
        }),
        conflicts: [],
        unansweredQuestions: [
          'Current application dates and eligibility need confirmation.'
        ]
      };
    }

    const enrichedFindings = result.verifiedFindings.map((finding) => {
      const sourceTypes = finding.citations
        .map((id) => getSourceType(citationMap.get(id)?.url))
        .filter((type) => type !== 'unknown');

      const sourceType = sourceTypes.includes('official_portal')
        ? 'official_portal'
        : sourceTypes.includes('scheme_guideline')
          ? 'scheme_guideline'
          : sourceTypes.length > 0
            ? 'other'
            : 'unknown';

      const officialEvidence = finding.citations.some((id) => {
        const citation = citationMap.get(id);
        return (
          citation &&
          !citation.isMock &&
          ['official_portal', 'scheme_guideline'].includes(
            getSourceType(citation.url)
          )
        );
      });

      return {
        ...finding,
        sourceType,
        verificationStatus: officialEvidence
          ? finding.verificationStatus
          : 'unverified',
        currentCycleStatus: officialEvidence
          ? finding.currentCycleStatus
          : 'unknown',
        confidence: officialEvidence ? finding.confidence : 'low',
        lastVerifiedAt: officialEvidence
          ? new Date().toISOString()
          : null
      };
    });

    await recordTrace({
      sessionId: state.sessionId,
      userId: state.userId,
      runId: state.runId,
      agentName: 'Verification',
      eventType: 'AGENT_COMPLETED',
      status: 'success',
      toolOutputSummary: {
        verifiedCount: enrichedFindings.length,
        conflictsCount: result.conflicts.length
      },
      durationMs: Date.now() - start
    });

    return {
      verifiedFindings: enrichedFindings,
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
      errors: [{
        agent: 'Verification',
        message: err.message,
        recoverable: true,
        timestamp: new Date()
      }]
    };
  }
}
