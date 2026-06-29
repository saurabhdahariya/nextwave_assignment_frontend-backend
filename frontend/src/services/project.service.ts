import { apiClient } from '@/lib/api-client';
import type { CreateProjectPayload, Project, UpdateProjectPayload } from '@/types/api';

export const projectService = {
  getProjects: async () => {
    const { data } = await apiClient.get<Project[]>('/projects');
    return data;
  },
  getProject: async (projectId: string) => {
    const { data } = await apiClient.get<Project>(`/projects/${projectId}`);
    return data;
  },
  createProject: async (payload: CreateProjectPayload) => {
    const { data } = await apiClient.post<Project>('/projects', payload);
    return data;
  },
  updateProject: async (projectId: string, payload: UpdateProjectPayload) => {
    const { data } = await apiClient.patch<Project>(`/projects/${projectId}`, payload);
    return data;
  },
  deleteProject: async (projectId: string) => {
    const { data } = await apiClient.delete<{ message: string }>(`/projects/${projectId}`);
    return data;
  },
};
