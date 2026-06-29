import type { Role, Task, TaskStatus, User } from '@/types/api';

export const roles = {
  admin: 'ADMIN',
  manager: 'MANAGER',
  member: 'MEMBER',
} as const satisfies Record<string, Role>;

export const managementRoles: Role[] = [roles.admin, roles.manager];
export const allRoles: Role[] = [roles.admin, roles.manager, roles.member];

export const hasRole = (user: User | undefined | null, allowedRoles: readonly Role[]) => Boolean(user && allowedRoles.includes(user.role));

export const canManageUsers = (user: User | undefined | null) => hasRole(user, [roles.admin]);
export const canManageProjects = (user: User | undefined | null) => hasRole(user, managementRoles);
export const canManageTasks = (user: User | undefined | null) => hasRole(user, managementRoles);
export const canAssignTasks = canManageTasks;
export const canViewTaskManagement = canManageTasks;
export const canViewMyTasks = (user: User | undefined | null) => hasRole(user, [roles.member]);

export const canUpdateTaskStatus = (user: User | undefined | null, task: Pick<Task, 'assigneeId'> | undefined | null) => {
  if (!user || !task) return false;
  return user.role === roles.admin || user.role === roles.manager || task.assigneeId === user.id;
};

export const isValidTaskStatusTransition = (task: Pick<Task, 'status' | 'lastActiveStatus'>, nextStatus: TaskStatus) => {
  if (nextStatus === task.status) return true;

  if (task.status === 'BLOCKED') {
    return Boolean(task.lastActiveStatus && nextStatus === task.lastActiveStatus);
  }

  if (nextStatus === 'BLOCKED' && task.status !== 'DONE') return true;

  return (
    (task.status === 'TODO' && nextStatus === 'IN_PROGRESS') ||
    (task.status === 'IN_PROGRESS' && nextStatus === 'IN_REVIEW') ||
    (task.status === 'IN_REVIEW' && nextStatus === 'DONE')
  );
};

export const getDefaultPathForRole = (role: Role) => (role === roles.member ? '/my-tasks' : '/');
