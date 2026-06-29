import { apiClient } from '@/lib/api-client';
import type { AuthResponse, User } from '@/types/api';

export type LoginPayload = {
  organizationSlug: string;
  email: string;
  password: string;
};

export const authService = {
  login: async (payload: LoginPayload) => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload, { skipAuthRefresh: true });
    return data;
  },
  getMe: async () => {
    const { data } = await apiClient.get<User>('/auth/me');
    return data;
  },
  logout: async (refreshToken: string) => {
    const { data } = await apiClient.post<{ message: string }>('/auth/logout', { refreshToken }, { skipAuthRefresh: true });
    return data;
  },
};
