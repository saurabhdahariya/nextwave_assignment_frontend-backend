import { formatPriority } from '@/common/formatters';
import { Badge } from '@/components/ui/badge';
import type { Priority } from '@/types/api';

const variants: Record<Priority, 'default' | 'secondary' | 'destructive'> = {
  LOW: 'secondary',
  MEDIUM: 'default',
  HIGH: 'destructive',
};

export const TaskPriorityBadge = ({ priority }: { priority: Priority }) => (
  <Badge variant={variants[priority]}>{formatPriority(priority)}</Badge>
);
