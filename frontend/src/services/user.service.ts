import { apiClient } from '@/lib/api-client';
import type { CreateUserPayload, UpdateUserPayload, User } from '@/types/api';

export const userService = {
  getUsers: async () => {
    const { data } = await apiClient.get<User[]>('/users');
    return data;
  },
  getAssignableUsers: async () => {
    const { data } = await apiClient.get<User[]>('/users/assignable');
    return data;
  },
  getUser: async (userId: string) => {
    const { data } = await apiClient.get<User>(`/users/${userId}`);
    return data;
  },
  createUser: async (payload: CreateUserPayload) => {
    const { data } = await apiClient.post<User>('/users', payload);
    return data;
  },
  updateUser: async (userId: string, payload: UpdateUserPayload) => {
    const { data } = await apiClient.patch<User>(`/users/${userId}`, payload);
    return data;
  },
  deleteUser: async (userId: string) => {
    const { data } = await apiClient.delete<User>(`/users/${userId}`);
    return data;
  },
};
