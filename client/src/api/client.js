import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

let refreshing = null;

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aurelia_token');
  if (token && !config.skipAuth) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === 'object' && body.success === true && Object.prototype.hasOwnProperty.call(body, 'data')) {
      const payload = body.data;
      if (body.meta && payload && typeof payload === 'object') payload.meta = body.meta;
      return payload;
    }
    return body;
  },
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    if (status === 401 && original && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true;
      refreshing = refreshing || api.post('/auth/refresh', {}, { skipAuth: true }).catch(() => null).finally(() => { refreshing = null; });
      const result = await refreshing;
      if (result?.accessToken) {
        localStorage.setItem('aurelia_token', result.accessToken);
        original.headers.Authorization = `Bearer ${result.accessToken}`;
        return api(original);
      }
      localStorage.removeItem('aurelia_token');
    }
    return Promise.reject(error);
  },
);

export const setToken = (token) => {
  if (token) localStorage.setItem('aurelia_token', token);
  else localStorage.removeItem('aurelia_token');
};

export default api;
