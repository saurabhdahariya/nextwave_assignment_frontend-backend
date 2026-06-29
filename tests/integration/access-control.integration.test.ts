import request from 'supertest';
import { Role } from '@prisma/client';
import { app, resetMockState, seedTask, seedUser, signAccessToken } from './helpers/test-app';

describe('access control integration', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('prevents a user from organization A from reading organization B resources', async () => {
    const managerA = seedUser({ id: 'manager-a', organizationId: 'org-a', role: Role.MANAGER });
    seedTask({ id: 'task-b', organizationId: 'org-b', assigneeId: 'member-b' });

    const accessToken = signAccessToken({
      userId: managerA.id,
      organizationId: managerA.organizationId,
      role: managerA.role,
    });

    const response = await request(app)
      .get('/tasks/task-b')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Task not found' });
  });

  it('blocks a manager from managing users', async () => {
    const manager = seedUser({ id: 'manager-1', organizationId: 'org-a', role: Role.MANAGER });
    const accessToken = signAccessToken({ userId: manager.id, organizationId: manager.organizationId, role: manager.role });

    const response = await request(app)
      .get('/users')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('allows a member to read assigned tasks and blocks unassigned task access', async () => {
    const member = seedUser({ id: 'member-1', organizationId: 'org-a', role: Role.MEMBER });
    seedUser({ id: 'member-2', organizationId: 'org-a', role: Role.MEMBER });
    seedTask({ id: 'task-assigned', organizationId: 'org-a', assigneeId: member.id, assignee: member });
    seedTask({ id: 'task-other', organizationId: 'org-a', assigneeId: 'member-2' });

    const accessToken = signAccessToken({ userId: member.id, organizationId: member.organizationId, role: member.role });

    const assignedResponse = await request(app)
      .get('/tasks/task-assigned')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(assignedResponse.status).toBe(200);
    expect(assignedResponse.body.id).toBe('task-assigned');
    expect(assignedResponse.body.assigneeId).toBe(member.id);

    const unassignedResponse = await request(app)
      .get('/tasks/task-other')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(unassignedResponse.status).toBe(403);
    expect(unassignedResponse.body).toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
      message: 'You can only access tasks assigned to you',
    });
  });
});
