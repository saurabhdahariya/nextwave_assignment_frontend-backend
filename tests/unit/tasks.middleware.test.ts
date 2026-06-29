import { Role, TaskStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { authorizeLoadedTaskStatusUpdate, restrictTaskListForMember } from '../../src/modules/tasks/tasks.middleware';

const response = {} as Response;
const next = jest.fn();

describe('task RBAC middleware', () => {
  beforeEach(() => next.mockReset());

  it('forces members to only query their own tasks', () => {
    const req = {
      user: { userId: 'member-1', organizationId: 'org-1', role: Role.MEMBER },
      query: { assigneeId: 'other-user' },
    } as unknown as Request;

    restrictTaskListForMember(req, response, next);

    expect(req.query.assigneeId).toBe('member-1');
    expect(next).toHaveBeenCalledWith();
  });

  it('blocks a member from updating status for someone else\'s task', () => {
    const req = {
      user: { userId: 'member-1', organizationId: 'org-1', role: Role.MEMBER },
      resources: {
        task: { id: 'task-1', organizationId: 'org-1', assigneeId: 'member-2', status: TaskStatus.TODO },
      },
    } as unknown as Request;

    authorizeLoadedTaskStatusUpdate(req, response, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: 'FORBIDDEN' }));
  });

  it('allows the assignee to update their own task status', () => {
    const req = {
      user: { userId: 'member-1', organizationId: 'org-1', role: Role.MEMBER },
      resources: {
        task: { id: 'task-1', organizationId: 'org-1', assigneeId: 'member-1', status: TaskStatus.TODO },
      },
    } as unknown as Request;

    authorizeLoadedTaskStatusUpdate(req, response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('allows a manager to update any task status in the organization', () => {
    const req = {
      user: { userId: 'manager-1', organizationId: 'org-1', role: Role.MANAGER },
      resources: {
        task: { id: 'task-1', organizationId: 'org-1', assigneeId: 'member-2', status: TaskStatus.TODO },
      },
    } as unknown as Request;

    authorizeLoadedTaskStatusUpdate(req, response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('allows an admin to update any task status in the organization', () => {
    const req = {
      user: { userId: 'admin-1', organizationId: 'org-1', role: Role.ADMIN },
      resources: {
        task: { id: 'task-1', organizationId: 'org-1', assigneeId: 'member-2', status: TaskStatus.TODO },
      },
    } as unknown as Request;

    authorizeLoadedTaskStatusUpdate(req, response, next);

    expect(next).toHaveBeenCalledWith();
  });
});
