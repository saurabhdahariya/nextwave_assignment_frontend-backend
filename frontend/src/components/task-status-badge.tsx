import { formatTaskStatus } from '@/common/formatters';
import { Badge } from '@/components/ui/badge';
import type { TaskStatus } from '@/types/api';

const variants: Record<TaskStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  TODO: 'outline',
  IN_PROGRESS: 'default',
  IN_REVIEW: 'secondary',
  BLOCKED: 'destructive',
  DONE: 'secondary',
};

export const TaskStatusBadge = ({ status }: { status: TaskStatus }) => (
  <Badge variant={variants[status]} className={status === 'DONE' ? 'bg-emerald-50 text-emerald-700' : undefined}>
    {formatTaskStatus(status)}
  </Badge>
);
