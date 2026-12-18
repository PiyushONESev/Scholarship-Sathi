import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const TOKEN_STORAGE_KEY = 'scholarship_saathi_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Normalized API error matching ScholarshipSaathi API_CONTRACT.md error envelope.
 */
export class ApiError extends Error {
  constructor({ message, code = 'UNKNOWN_ERROR', status = 0, details = [] }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    // Unwrap standard { success: true, data: ... } envelope when present
    if (
      response.data &&
      typeof response.data === 'object' &&
      'success' in response.data
    ) {
      return response.data.data;
    }
    return response.data;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      const errBody = data?.error || {};
      return Promise.reject(
        new ApiError({
          status,
          code: errBody.code || `HTTP_${status}`,
          message:
            errBody.message ||
            data?.message ||
            `Request failed with status ${status}.`,
          details: Array.isArray(errBody.details) ? errBody.details : [],
        })
      );
    }

    if (error.request) {
      return Promise.reject(
        new ApiError({
          status: 0,
          code: 'NETWORK_ERROR',
          message:
            'Unable to reach the ScholarshipSaathi backend server. Sample UI data is available for preview.',
        })
      );
    }

    return Promise.reject(
      new ApiError({
        status: 0,
        code: 'CLIENT_ERROR',
        message: error.message || 'An unexpected client error occurred.',
      })
    );
  }
);

export { API_BASE_URL };
export default api;
