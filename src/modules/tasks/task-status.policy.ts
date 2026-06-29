import { TaskStatus } from '@prisma/client';

const activeStatuses: TaskStatus[] = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW];

const transitions: Record<TaskStatus, TaskStatus[]> = {
  [TaskStatus.TODO]: [TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.IN_REVIEW, TaskStatus.BLOCKED],
  [TaskStatus.IN_REVIEW]: [TaskStatus.DONE, TaskStatus.BLOCKED],
  [TaskStatus.BLOCKED]: [], // Special: Can transition back to lastActiveStatus via canTransitionTaskStatus
  [TaskStatus.DONE]: [],
};

export const canTransitionTaskStatus = (
  currentStatus: TaskStatus,
  nextStatus: TaskStatus,
  lastActiveStatus?: TaskStatus | null,
): boolean => {
  if (currentStatus === TaskStatus.BLOCKED) {
    return Boolean(lastActiveStatus && activeStatuses.includes(lastActiveStatus) && nextStatus === lastActiveStatus);
  }

  return transitions[currentStatus].includes(nextStatus);
};

export const isActiveTaskStatus = (status: TaskStatus): boolean => activeStatuses.includes(status);
