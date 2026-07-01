import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8081',
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Project APIs
export const projectApi = {
  getAll: () => api.get('/api/projects'),
  getById: (id) => api.get(`/api/projects/${id}`),
  create: (data) => api.post('/api/projects', data),
  update: (id, data) => api.put(`/api/projects/${id}`, data),
  delete: (id) => api.delete(`/api/projects/${id}`),
  getMembers: (id) => api.get(`/api/projects/${id}/members`),
  addMember: (id, data) => api.post(`/api/projects/${id}/members`, data),
  removeMember: (id, memberId) => api.delete(`/api/projects/${id}/members/${memberId}`),
  updateMemberRole: (id, memberId, data) => api.patch(`/api/projects/${id}/members/${memberId}/role`, data),
  getMessages: (id) => api.get(`/api/projects/${id}/messages`),
  sendMessage: (id, data) => api.post(`/api/projects/${id}/messages`, data),
};

// Task APIs
export const taskApi = {
  getByProject: (projectId) => api.get(`/api/tasks/project/${projectId}`),
  getById: (id) => api.get(`/api/tasks/${id}`),
  create: (data) => api.post('/api/tasks', data),
  update: (id, data) => api.put(`/api/tasks/${id}`, data),
  delete: (id) => api.delete(`/api/tasks/${id}`),
  getComments: (id) => api.get(`/api/tasks/${id}/comments`),
  addComment: (id, data) => api.post(`/api/tasks/${id}/comments`, data),
};

// Notification APIs
export const notificationApi = {
  getAll: () => api.get('/api/notifications'),
  getUnreadCount: () => api.get('/api/notifications/unread-count'),
  markAsRead: (id) => api.patch(`/api/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/api/notifications/read-all'),
};