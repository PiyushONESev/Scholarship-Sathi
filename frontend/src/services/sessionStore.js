import {
  SAMPLE_SESSIONS,
  SAMPLE_STUDENT_PROFILE,
} from '../data/sampleResearchData';
import researchService from './researchService';
import { getAuthToken } from './apiClient';
import profileService from './profileService';

const SESSIONS_STORAGE_KEY = 'scholarship_saathi_sample_sessions_v1';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadLocalSampleSessions() {
  try {
    const raw = sessionStorage.getItem(SESSIONS_STORAGE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw);

      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to load sample sessions:', err);
  }

  return clone(SAMPLE_SESSIONS);
}

function saveLocalSampleSessions(sessions) {
  try {
    sessionStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage issues
  }
}

/**
 * Generates an editable sample plan locally when backend API is offline/unauthenticated
 * so the user can test the full Research Dashboard -> Workspace -> Results UX.
 * Clearly flagged as sample data (`isSampleData: true`).
 */
function buildSamplePlanForQuestion(question, profile) {
  const cleanQuestion = question.trim();
  const shortTitle =
    cleanQuestion.length > 64
      ? `${cleanQuestion.slice(0, 61)}...`
      : cleanQuestion;
  const now = new Date().toISOString();
  const id = `sample-session-${Date.now()}`;
  const country = profile?.country || 'India';
  const field = profile?.fieldOfStudy || 'Computer Science';
  const level = profile?.targetDegree || profile?.educationLevel || 'Masters';

  return {
    id,
    isSampleData: true,
    title: shortTitle,
    status: 'PLAN_READY',
    planApproved: false,
    activeRunId: null,
    createdAt: now,
    updatedAt: now,
    originalQuestion: cleanQuestion,
    documentIds: [],
    researchPlan: {
      objective: `Sample plan for ${country} applicant targeting ${level} in ${field}: "${cleanQuestion}"`,
      subQuestions: [
        {
          id: `sq-${Date.now()}-1`,
          question: `What official government or university scholarships match: "${cleanQuestion}"?`,
          sourceTargets: ['web'],
          searchQueries: [`${cleanQuestion} official scholarship eligibility`],
          enabled: true,
        },
        {
          id: `sq-${Date.now()}-2`,
          question: `What academic GPA, citizenship (${country}), and deadline rules apply for ${level} intake?`,
          sourceTargets: ['web', 'documents'],
          searchQueries: [`${level} ${field} scholarship deadline ${country}`],
          enabled: true,
        },
        {
          id: `sq-${Date.now()}-3`,
          question:
            'Are there conflicting award amounts, bond clauses, or application cutoffs across sources?',
          sourceTargets: ['web', 'documents'],
          searchQueries: [`${cleanQuestion} stipend requirements`],
          enabled: true,
        },
      ],
    },
    agents: [
      {
        agentName: 'Planner',
        role: 'Decomposes question into verifiable sub-questions',
        status: 'completed',
        durationMs: 1120,
        summary: 'Sample plan generated for UI review. Edit sub-questions or approve to continue.',
      },
      {
        agentName: 'WebResearch',
        role: 'Queries official scholarship portals & web sources',
        status: 'pending',
        durationMs: null,
        summary: 'Waiting for plan approval.',
      },
      {
        agentName: 'DocumentResearch',
        role: 'Searches uploaded PDFs and internal knowledge base',
        status: 'pending',
        durationMs: null,
        summary: 'Waiting for plan approval.',
      },
      {
        agentName: 'Verification',
        role: 'Cross-checks criteria, dates, and detects conflicts',
        status: 'pending',
        durationMs: null,
        summary: 'Waiting for research branches.',
      },
      {
        agentName: 'Report',
        role: 'Synthesizes cited findings and open questions',
        status: 'pending',
        durationMs: null,
        summary: 'Waiting for verification.',
      },
    ],
    traces: [],
    report: null,
    citations: [],
    followUps: [],
  };
}

export const sessionStore = {
  async listSessions({ forceSample = false } = {}) {
    const token = getAuthToken();
    if (token && !forceSample) {
      try {
        const res = await researchService.listSessions({ page: 1, limit: 20 });
        if (res?.items) {
          return {
            source: 'api',
            sessions: res.items.map((item) => ({ ...item, isSampleData: false })),
          };
        }
      } catch {
        // Fallback cleanly to sample data when backend is unreachable
      }
    }

    return {
      source: 'sample',
      sessions: loadLocalSampleSessions(),
    };
  },

  async getSession(sessionId) {
    const token = getAuthToken();
    if (token && sessionId && !sessionId.startsWith('sample-')) {
      try {
        const res = await researchService.getSession(sessionId);
        if (res?.session) {
          let traces = [];
          try {
            const traceRes = await researchService.getTraces(sessionId);
            traces = traceRes?.items || [];
          } catch {
            traces = [];
          }
          return {
            source: 'api',
            session: { ...res.session, traces, isSampleData: false },
          };
        }
      } catch (err) {
        if (err?.status === 404) {
          throw err;
        }
      }
    }

    const sessions = loadLocalSampleSessions();
    const match = sessionId
      ? sessions.find((s) => s.id === sessionId)
      : sessions[0];

    if (!match) {
      return { source: 'sample', session: null };
    }

    return {
      source: 'sample',
      session: clone(match),
    };
  },

  async createSessionPlan(question) {
    const { profile } = await profileService.getProfile();
    const token = getAuthToken();

    if (token) {
      try {
        const res = await researchService.createPlan({
          question,
          profileOverride: profileService.toApiProfileOverride(
            profile || SAMPLE_STUDENT_PROFILE
          ),
        });
        if (res?.session) {
          return {
            source: 'api',
            session: { ...res.session, isSampleData: false },
          };
        }
      } catch {
        // Fall through to clearly labeled sample plan preview
      }
    }

    const newSession = buildSamplePlanForQuestion(question, profile);
    const sessions = loadLocalSampleSessions();
    const updated = [newSession, ...sessions];
    saveLocalSampleSessions(updated);

    return {
      source: 'sample',
      session: clone(newSession),
    };
  },

  async saveSampleSession(updatedSession) {
    const sessions = loadLocalSampleSessions();
    const idx = sessions.findIndex((s) => s.id === updatedSession.id);
    if (idx >= 0) {
      sessions[idx] = clone(updatedSession);
    } else {
      sessions.unshift(clone(updatedSession));
    }
    saveLocalSampleSessions(sessions);
    return clone(updatedSession);
  },

  resetSampleSessions() {
    const fresh = clone(SAMPLE_SESSIONS);
    saveLocalSampleSessions(fresh);
    return fresh;
  },
};

export default sessionStore;
