import apiClient from './apiClient';

/**
 * Research Workflow & Traces API service aligned with docs/API_CONTRACT.md Sections 2, 5 & 6.
 */
export const researchService = {
  async getHealth() {
    return apiClient.get('/health');
  },

  async listSessions({ page = 1, limit = 20, status } = {}) {
    return apiClient.get('/research', {
      params: {
        page,
        limit,
        ...(status ? { status } : {}),
      },
    });
  },

  async getSession(sessionId) {
    return apiClient.get(`/research/${sessionId}`);
  },

  async createPlan({ question, documentIds = [], profileOverride } = {}) {
    return apiClient.post('/research/plan', {
      question,
      documentIds,
      ...(profileOverride ? { profileOverride } : {}),
    });
  },

  async updatePlan(sessionId, { objective, subQuestions, approve = false }) {
    return apiClient.patch(`/research/${sessionId}/plan`, {
      objective,
      subQuestions,
      approve,
    });
  },

  async approvePlan(sessionId) {
    return apiClient.post(`/research/${sessionId}/approve`, { approved: true });
  },

  async executeResearch(sessionId, { documentIds, idempotencyKey } = {}) {
    return apiClient.post(
      `/research/${sessionId}/execute`,
      documentIds ? { documentIds } : {},
      idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : undefined
    );
  },

  async askFollowUp(sessionId, { question, idempotencyKey }) {
    return apiClient.post(
      `/research/${sessionId}/followup`,
      { question },
      idempotencyKey
        ? { headers: { 'Idempotency-Key': idempotencyKey } }
        : undefined
    );
  },

  async getTraces(sessionId, { page = 1, limit = 50, runId } = {}) {
    return apiClient.get(`/research/${sessionId}/traces`, {
      params: {
        page,
        limit,
        ...(runId ? { runId } : {}),
      },
    });
  },

  async createStreamTicket(sessionId) {
    return apiClient.post(`/research/${sessionId}/stream-ticket`);
  },
};

export default researchService;
