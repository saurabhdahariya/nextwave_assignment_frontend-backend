import { Prisma } from '@prisma/client';

export const safeTaskAssigneeSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} satisfies Prisma.UserSelect;

export const safeTaskProjectSelect = {
  id: true,
  organizationId: true,
  name: true,
  description: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProjectSelect;

export const safeTaskStatusHistorySelect = {
  id: true,
  taskId: true,
  fromStatus: true,
  toStatus: true,
  changedById: true,
  changedAt: true,
} satisfies Prisma.TaskStatusHistorySelect;

export const taskResponseSelect = {
  id: true,
  organizationId: true,
  projectId: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  assigneeId: true,
  createdById: true,
  updatedById: true,
  dueDate: true,
  completedAt: true,
  lastActiveStatus: true,
  createdAt: true,
  updatedAt: true,
  assignee: {
    select: safeTaskAssigneeSelect,
  },
  project: {
    select: safeTaskProjectSelect,
  },
} satisfies Prisma.TaskSelect;

export const taskDetailResponseSelect = {
  ...taskResponseSelect,
  statusHistory: {
    orderBy: { changedAt: 'asc' as const },
    select: safeTaskStatusHistorySelect,
  },
} satisfies Prisma.TaskSelect;
