import apiClient, { setAuthToken } from './apiClient';

/**
 * Auth API service aligned with docs/API_CONTRACT.md Section 3.
 */
export const authService = {
  async register(payload) {
    const data = await apiClient.post('/auth/register', payload);
    if (data?.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async login(credentials) {
    const data = await apiClient.post('/auth/login', credentials);
    if (data?.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  async getMe() {
    return apiClient.get('/auth/me');
  },

  logout() {
    setAuthToken(null);
  },
};

export default authService;
