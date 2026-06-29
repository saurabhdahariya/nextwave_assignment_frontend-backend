import type { Priority, Role, TaskStatus } from '@/types/api';

export const taskStatuses: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED'];
export const taskPriorities: Priority[] = ['LOW', 'MEDIUM', 'HIGH'];
export const userRoles: Role[] = ['ADMIN', 'MANAGER', 'MEMBER'];
