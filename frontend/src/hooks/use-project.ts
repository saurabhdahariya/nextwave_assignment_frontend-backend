import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { queryKeys } from '@/lib/query-keys';

export const useProject = (projectId: string) => useQuery({ queryKey: queryKeys.project(projectId), queryFn: () => projectService.getProject(projectId), enabled: Boolean(projectId) });

export const useProjectTasks = (projectId: string) => {
  const tasksQuery = useQuery({ queryKey: queryKeys.tasks({ projectId }), queryFn: () => taskService.getAllTasks() });

  return useMemo(() => ({
    ...tasksQuery,
    data: tasksQuery.data?.filter((task) => task.projectId === projectId) ?? [],
  }), [projectId, tasksQuery]);
};
