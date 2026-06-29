import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { taskService } from '@/services/task.service';

export const useTask = (taskId: string) => {
  return useQuery({
    queryKey: queryKeys.task(taskId),
    queryFn: () => taskService.getTask(taskId),
    enabled: Boolean(taskId),
  });
};
