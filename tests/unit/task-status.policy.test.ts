import { TaskStatus } from '@prisma/client';
import { canTransitionTaskStatus } from '../../src/modules/tasks/task-status.policy';

describe('task status transition policy', () => {
  it('allows the forward happy path transitions', () => {
    expect(canTransitionTaskStatus(TaskStatus.TODO, TaskStatus.IN_PROGRESS)).toBe(true);
    expect(canTransitionTaskStatus(TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)).toBe(true);
    expect(canTransitionTaskStatus(TaskStatus.IN_REVIEW, TaskStatus.DONE)).toBe(true);
  });

  it('allows blocking from active states and restoring from blocked', () => {
    expect(canTransitionTaskStatus(TaskStatus.TODO, TaskStatus.BLOCKED)).toBe(true);
    expect(canTransitionTaskStatus(TaskStatus.BLOCKED, TaskStatus.IN_PROGRESS, TaskStatus.IN_PROGRESS)).toBe(true);
  });

  it('rejects invalid transitions', () => {
    expect(canTransitionTaskStatus(TaskStatus.TODO, TaskStatus.DONE)).toBe(false);
    expect(canTransitionTaskStatus(TaskStatus.DONE, TaskStatus.BLOCKED)).toBe(false);
    expect(canTransitionTaskStatus(TaskStatus.BLOCKED, TaskStatus.DONE, TaskStatus.IN_PROGRESS)).toBe(false);
  });
});
