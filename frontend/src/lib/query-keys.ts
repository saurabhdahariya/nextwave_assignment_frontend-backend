export const queryKeys = {
  authUser: ['auth', 'me'] as const,
  tasks: (filters?: Record<string, unknown>) => ['tasks', filters ?? {}] as const,
  task: (taskId: string) => ['task', taskId] as const,
  projects: ['projects'] as const,
  project: (projectId: string) => ['project', projectId] as const,
  users: ['users'] as const,
  user: (userId: string) => ['user', userId] as const,
  analytics: ['analytics', 'tasks'] as const,
  dashboard: ['dashboard'] as const,
};
