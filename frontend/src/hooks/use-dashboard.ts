import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analytics.service';
import { taskService } from '@/services/task.service';
import { queryKeys } from '@/lib/query-keys';
import { useAuthUser } from '@/hooks/use-auth';

export const useDashboardData = () => {
  const userQuery = useAuthUser();
  const tasksQuery = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => taskService.getAllTasks() });
  const shouldLoadAnalytics = Boolean(userQuery.data && userQuery.data.role !== 'MEMBER');
  const analyticsQuery = useQuery({
    queryKey: queryKeys.analytics,
    queryFn: analyticsService.getTaskAnalytics,
    enabled: shouldLoadAnalytics,
  });

  const data = useMemo(() => {
    const tasks = tasksQuery.data ?? [];
    const currentUser = userQuery.data;
    const overdueTasks = currentUser?.role === 'MEMBER'
      ? tasks.filter((task) => task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE').length
      : (analyticsQuery.data ?? []).reduce((sum, row) => sum + row.overdueTaskCount, 0);

    return {
      tasks,
      stats: {
        total: tasks.length,
        done: tasks.filter((task) => task.status === 'DONE').length,
        inProgress: tasks.filter((task) => task.status === 'IN_PROGRESS').length,
        inReview: tasks.filter((task) => task.status === 'IN_REVIEW').length,
        blocked: tasks.filter((task) => task.status === 'BLOCKED').length,
        overdue: overdueTasks,
      },
      prioritySummary: {
        high: tasks.filter((task) => task.priority === 'HIGH').length,
        medium: tasks.filter((task) => task.priority === 'MEDIUM').length,
        low: tasks.filter((task) => task.priority === 'LOW').length,
      },
      assignedTasks: currentUser ? tasks.filter((task) => task.assigneeId === currentUser.id).slice(0, 5) : [],
      upcomingDeadlines: tasks.filter((task) => task.dueDate).sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()).slice(0, 5),
      recentTasks: [...tasks].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5),
    };
  }, [analyticsQuery.data, tasksQuery.data, userQuery.data]);

  return {
    ...tasksQuery,
    data,
    analytics: analyticsQuery.data ?? [],
    analyticsError: analyticsQuery.isError,
    isLoading: tasksQuery.isLoading || userQuery.isLoading || (shouldLoadAnalytics && analyticsQuery.isLoading && !tasksQuery.data),
    isError: tasksQuery.isError || userQuery.isError,
  };
};
