import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (email: string, password: string, role: string) =>
    api.post('/auth/login', { email, password, role }),
  register: (data: Record<string, unknown>) =>
    api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const healthApi = {
  getRecords: (userId: string, limit = 24) =>
    api.get(`/health/records/${userId}?limit=${limit}`),
  getLatest: (userId: string) =>
    api.get(`/health/latest/${userId}`),
  getHistory: (userId: string, days = 7) =>
    api.get(`/health/history/${userId}?days=${days}`),
  triggerAnalysis: (userId: string) =>
    api.post(`/health/analyze/${userId}`),
};

export const medicationApi = {
  getSchedule: (userId: string) =>
    api.get(`/medications/schedule/${userId}`),
  acknowledge: (reminderId: string) =>
    api.post(`/medications/acknowledge/${reminderId}`),
  getAdherence: (userId: string, days = 30) =>
    api.get(`/medications/adherence/${userId}?days=${days}`),
};

export const emergencyApi = {
  triggerSOS: (userId: string, location?: string) =>
    api.post('/emergency/sos', { userId, location }),
  getEvents: (caregiverId: string) =>
    api.get(`/emergency/events/${caregiverId}`),
  resolve: (eventId: string) =>
    api.post(`/emergency/resolve/${eventId}`),
};

export const agentApi = {
  getStatuses: () => api.get('/agents/status'),
  runHealthCheck: (userId: string) =>
    api.post(`/agents/health-check/${userId}`),
  generateSummary: (userId: string) =>
    api.post(`/agents/summary/${userId}`),
  chat: (userId: string, message: string, sessionId?: string) =>
    api.post('/agents/chat', { userId, message, sessionId }),
};

export const reportApi = {
  getWeekly: (userId: string) =>
    api.get(`/reports/weekly/${userId}`),
  getDaily: (userId: string) =>
    api.get(`/reports/daily/${userId}`),
  getAlerts: (caregiverId: string, limit = 50) =>
    api.get(`/reports/alerts/${caregiverId}?limit=${limit}`),
};
