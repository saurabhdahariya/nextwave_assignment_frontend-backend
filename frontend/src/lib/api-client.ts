import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { clearStoredAuth, getStoredAuth, setStoredAuth } from '@/lib/storage';
import type { ApiError, AuthResponse } from '@/types/api';

type RequestConfig = InternalAxiosRequestConfig & { _retry?: boolean; skipAuthRefresh?: boolean };

const API_BASE_URL = import.meta.env.PUBLIC_API_BASE_URL ?? 'http://localhost:3000';

let refreshPromise: Promise<string | null> | null = null;

const redirectToLogin = () => {
  if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  const auth = getStoredAuth();
  if (!auth?.refreshToken) return null;

  const response = await axios.post<AuthResponse>(`${API_BASE_URL}/auth/refresh`, { refreshToken: auth.refreshToken }, { headers: { 'Content-Type': 'application/json' } });
  setStoredAuth({
    accessToken: response.data.accessToken,
    refreshToken: response.data.refreshToken,
    organizationSlug: auth.organizationSlug,
  });

  return response.data.accessToken;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const auth = getStoredAuth();
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const request = error.config as RequestConfig | undefined;
    const auth = getStoredAuth();

    if (!request || request.skipAuthRefresh || error.response?.status !== 401 || request._retry || !auth?.refreshToken) {
      if (error.response?.status === 401 && !request?.skipAuthRefresh) {
        clearStoredAuth();
      }
      return Promise.reject(error);
    }

    request._retry = true;

    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const accessToken = await refreshPromise;

      if (!accessToken) {
        clearStoredAuth();
        redirectToLogin();
        return Promise.reject(error);
      }

      request.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(request);
    } catch (refreshError) {
      clearStoredAuth();
      redirectToLogin();
      return Promise.reject(refreshError);
    }
  },
);

export const getApiErrorMessage = (error: unknown, fallback = 'Something went wrong') => {
  if (axios.isAxiosError<ApiError>(error)) {
    return error.response?.data?.message ?? fallback;
  }

  if (error instanceof Error) return error.message;
  return fallback;
};
