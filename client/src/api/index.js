const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'Request failed' } }));
    throw new Error(error.error?.message || 'Request failed');
  }

  return response.json();
}

export const api = {
  // Projects
  getProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  getExportData: (id) => request(`/projects/${id}/export`),

  // Contacts
  createContact: (projectId, data) => request(`/projects/${projectId}/contacts`, { method: 'POST', body: JSON.stringify(data) }),
  updateContact: (id, data) => request(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContact: (id) => request(`/contacts/${id}`, { method: 'DELETE' }),

  // Data Requests
  createDataRequest: (projectId, data) => request(`/projects/${projectId}/data-requests`, { method: 'POST', body: JSON.stringify(data) }),
  updateDataRequest: (id, data) => request(`/data-requests/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateDataRequestStatus: (id, status) => request(`/data-requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteDataRequest: (id) => request(`/data-requests/${id}`, { method: 'DELETE' }),

  // Activity Logs
  createActivityLog: (itemId, entry) => request(`/data-requests/${itemId}/activity-logs`, { method: 'POST', body: JSON.stringify({ entry }) }),
};
