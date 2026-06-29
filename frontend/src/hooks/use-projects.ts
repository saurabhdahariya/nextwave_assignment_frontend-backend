import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectService } from '@/services/project.service';
import { taskService } from '@/services/task.service';
import { queryKeys } from '@/lib/query-keys';
import type { CreateProjectPayload, UpdateProjectPayload } from '@/types/api';

export const useProjects = () => useQuery({ queryKey: queryKeys.projects, queryFn: projectService.getProjects });

export const useProjectCards = () => {
  const projectsQuery = useProjects();
  const tasksQuery = useQuery({ queryKey: queryKeys.tasks({ scope: 'projects' }), queryFn: () => taskService.getAllTasks() });

  const cards = useMemo(() => {
    if (!projectsQuery.data || !tasksQuery.data) return [];
    return projectsQuery.data.map((project) => {
      const tasks = tasksQuery.data.filter((task) => task.projectId === project.id);
      const completedTasks = tasks.filter((task) => task.status === 'DONE').length;
      const completionPercentage = tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);
      return { ...project, taskCount: tasks.length, completionPercentage };
    });
  }, [projectsQuery.data, tasksQuery.data]);

  return { cards, isLoading: projectsQuery.isLoading || tasksQuery.isLoading, isError: projectsQuery.isError || tasksQuery.isError };
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectPayload) => projectService.createProject(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
};

export const useUpdateProject = (projectId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProjectPayload) => projectService.updateProject(projectId, payload),
    onSuccess: (project) => {
      queryClient.setQueryData(queryKeys.project(projectId), project);
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (projectId: string) => projectService.deleteProject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
};
