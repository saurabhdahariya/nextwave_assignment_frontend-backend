import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { taskService, type PaginatedTaskFilters, type TaskFilters } from '@/services/task.service';
import type { CreateTaskPayload, Task, TaskListResponse, TaskStatus, UpdateTaskPayload } from '@/types/api';

export const useTasks = (filters?: TaskFilters) => {
  return useQuery({
    queryKey: queryKeys.tasks(filters),
    queryFn: () => taskService.getAllTasks(filters),
  });
};

export const useTaskPage = (filters?: PaginatedTaskFilters) => {
  return useQuery<TaskListResponse>({
    queryKey: queryKeys.tasks(filters),
    queryFn: () => taskService.getTasksPage(filters),
  });
};

export const useTaskFilters = (tasks: Task[]) => useMemo(() => ({
  assignees: Array.from(new Map(tasks.filter((task) => task.assignee).map((task) => [task.assignee!.id, { label: task.assignee!.name, value: task.assignee!.id }])).values()),
}), [tasks]);

const invalidateTaskCollections = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ['tasks'] });
  queryClient.invalidateQueries({ queryKey: queryKeys.analytics });
  queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
  queryClient.invalidateQueries({ queryKey: queryKeys.projects });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => taskService.createTask(payload),
    onSuccess: (task) => {
      queryClient.setQueryData(queryKeys.task(task.id), task);
      invalidateTaskCollections(queryClient);
    },
  });
};

export const useUpdateTask = (taskId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateTaskPayload) => taskService.updateTask(taskId, payload),
    onSuccess: (task) => {
      queryClient.setQueryData(queryKeys.task(taskId), task);
      invalidateTaskCollections(queryClient);
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId: string) => taskService.deleteTask(taskId),
    onSuccess: (_result, taskId) => {
      queryClient.removeQueries({ queryKey: queryKeys.task(taskId) });
      invalidateTaskCollections(queryClient);
    },
  });
};

export const useUpdateTaskStatus = (taskId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (status: TaskStatus) => taskService.updateTaskStatus(taskId, status),
    onMutate: async (nextStatus) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.task(taskId) });
      const previousTask = queryClient.getQueryData<Task>(queryKeys.task(taskId));
      if (previousTask) {
        queryClient.setQueryData<Task>(queryKeys.task(taskId), { ...previousTask, status: nextStatus });
      }
      return { previousTask };
    },
    onError: (_error, _status, context) => {
      if (context?.previousTask) {
        queryClient.setQueryData(queryKeys.task(taskId), context.previousTask);
      }
    },
    onSuccess: (updatedTask) => {
      queryClient.setQueryData(queryKeys.task(taskId), updatedTask);
      invalidateTaskCollections(queryClient);
    },
  });
};
