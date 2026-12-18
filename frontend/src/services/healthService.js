import api from './api';

/**
 * Health-check service calling GET /health.
 * Returns normalized { ok, data, error } for clean loading/error handling in UI.
 */
export const healthService = {
  async checkHealth() {
    const data = await api.get('/health');
    return data;
  },
};

export default healthService;
