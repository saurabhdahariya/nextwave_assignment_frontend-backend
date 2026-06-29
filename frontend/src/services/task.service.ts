import { apiClient } from '@/lib/api-client';
import type { CreateTaskPayload, Priority, Task, TaskListResponse, TaskStatus, UpdateTaskPayload } from '@/types/api';

export type TaskFilters = {
  status?: TaskStatus | 'ALL';
  priority?: Priority | 'ALL';
  assigneeId?: string | 'ALL';
};

export type PaginatedTaskFilters = TaskFilters & {
  page?: number;
  limit?: number;
};

const normalizeFilters = (filters?: TaskFilters) => ({
  ...(filters?.status && filters.status !== 'ALL' ? { status: filters.status } : {}),
  ...(filters?.priority && filters.priority !== 'ALL' ? { priority: filters.priority } : {}),
  ...(filters?.assigneeId && filters.assigneeId !== 'ALL' ? { assigneeId: filters.assigneeId } : {}),
});

export const taskService = {
  getTasks: async (page = 1, limit = 100, filters?: TaskFilters) => {
    const { data } = await apiClient.get<TaskListResponse>('/tasks', { params: { page, limit, ...normalizeFilters(filters) } });
    return data;
  },
  getTasksPage: async (filters?: PaginatedTaskFilters) => {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 10;
    const { data } = await apiClient.get<TaskListResponse>('/tasks', {
      params: { page, limit, ...normalizeFilters(filters) },
    });
    return data;
  },
  getAllTasks: async (filters?: TaskFilters) => {
    const firstPage = await taskService.getTasks(1, 100, filters);
    if (firstPage.meta.totalPages <= 1) return firstPage.items;

    const pages = await Promise.all(
      Array.from({ length: firstPage.meta.totalPages - 1 }, (_, index) => taskService.getTasks(index + 2, 100, filters)),
    );

    return [firstPage, ...pages].flatMap((page) => page.items);
  },
  getTask: async (taskId: string) => {
    const { data } = await apiClient.get<Task>(`/tasks/${taskId}`);
    return data;
  },
  createTask: async (payload: CreateTaskPayload) => {
    const { data } = await apiClient.post<Task>('/tasks', payload);
    return data;
  },
  updateTask: async (taskId: string, payload: UpdateTaskPayload) => {
    const { data } = await apiClient.patch<Task>(`/tasks/${taskId}`, payload);
    return data;
  },
  updateTaskStatus: async (taskId: string, status: TaskStatus) => {
    const { data } = await apiClient.patch<Task>(`/tasks/${taskId}/status`, { status });
    return data;
  },
  deleteTask: async (taskId: string) => {
    await apiClient.delete(`/tasks/${taskId}`);
  },
};
