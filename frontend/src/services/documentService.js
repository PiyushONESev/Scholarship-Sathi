import apiClient from './apiClient';

/**
 * Document Upload & Retrieval API service aligned with docs/API_CONTRACT.md Section 4.
 */
export const documentService = {
  async listDocuments({ page = 1, limit = 20 } = {}) {
    return apiClient.get('/documents', {
      params: { page, limit },
    });
  },

  async uploadDocument(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('file', file);

    return apiClient.post('/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
  },

  async deleteDocument(documentId) {
    return apiClient.delete(`/documents/${documentId}`);
  },
};

export default documentService;
