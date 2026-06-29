import { format, formatDistanceToNowStrict, isPast } from 'date-fns';
import type { Priority, TaskStatus } from '@/types/api';

const labelize = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const formatTaskStatus = (status: TaskStatus) => labelize(status);

export const formatPriority = (priority: Priority) => labelize(priority);

export const formatDate = (value?: string | null) => {
  if (!value) return '—';
  return format(new Date(value), 'MMM d, yyyy');
};

export const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  return format(new Date(value), 'MMM d, yyyy • h:mm a');
};

export const formatRelativeDueDate = (value?: string | null) => {
  if (!value) return 'No due date';
  return formatDistanceToNowStrict(new Date(value), { addSuffix: true });
};

export const isTaskOverdue = (dueDate?: string | null, status?: TaskStatus) => {
  if (!dueDate || status === 'DONE') return false;
  return isPast(new Date(dueDate));
};
