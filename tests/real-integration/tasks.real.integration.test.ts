import request from 'supertest';
import { Role, TaskStatus } from '@prisma/client';
import { app } from '../../src/app';
import { redis } from '../../src/lib/redis';
import {
  authHeader,
  connectIntegrationServices,
  createOrganization,
  createProject,
  createTask,
  createUser,
  disconnectIntegrationServices,
  expectNoSensitiveFields,
  expectSafeAssignee,
  login,
  resetIntegrationState,
} from './helpers/runtime';

describe('real tasks integration', () => {
  beforeAll(async () => {
    await connectIntegrationServices();
  });

  afterAll(async () => {
    await resetIntegrationState();
    await disconnectIntegrationServices();
  });

  beforeEach(async () => {
    await resetIntegrationState();
  });

  it('gets tasks with pagination/filtering, keeps tenant isolation, and uses Redis caching for assignee-scoped lists', async () => {
    const orgA = await createOrganization('org-a', 'Org A');
    const adminA = await createUser({ organizationId: orgA.id, name: 'Admin A', email: 'admin-a@example.com', role: Role.ADMIN });
    const memberA = await createUser({ organizationId: orgA.id, name: 'Member A', email: 'member-a@example.com', role: Role.MEMBER });
    const memberA2 = await createUser({ organizationId: orgA.id, name: 'Member A2', email: 'member-a2@example.com', role: Role.MEMBER });
    const projectA = await createProject({ organizationId: orgA.id, createdById: adminA.id, name: 'Project A', description: 'Primary project' });
    await createTask({ organizationId: orgA.id, projectId: projectA.id, createdById: adminA.id, updatedById: adminA.id, assigneeId: memberA.id, title: 'Todo task', status: TaskStatus.TODO });
    await createTask({ organizationId: orgA.id, projectId: projectA.id, createdById: adminA.id, updatedById: adminA.id, assigneeId: memberA.id, title: 'In review task', status: TaskStatus.IN_REVIEW });
    await createTask({ organizationId: orgA.id, projectId: projectA.id, createdById: adminA.id, updatedById: adminA.id, assigneeId: memberA2.id, title: 'Other assignee task', status: TaskStatus.TODO });

    const orgB = await createOrganization('org-b', 'Org B');
    const adminB = await createUser({ organizationId: orgB.id, name: 'Admin B', email: 'admin-b@example.com', role: Role.ADMIN });
    const memberB = await createUser({ organizationId: orgB.id, name: 'Member B', email: 'member-b@example.com', role: Role.MEMBER });
    const projectB = await createProject({ organizationId: orgB.id, createdById: adminB.id, name: 'Project B' });
    await createTask({ organizationId: orgB.id, projectId: projectB.id, createdById: adminB.id, updatedById: adminB.id, assigneeId: memberB.id, title: 'Cross tenant task', status: TaskStatus.TODO });

    const adminLogin = await login('org-a', 'admin-a@example.com');
    const memberLogin = await login('org-a', 'member-a@example.com');

    const pagedResponse = await request(app)
      .get(`/tasks?page=1&limit=1&status=TODO&assigneeId=${memberA.id}`)
      .set(authHeader(adminLogin.accessToken));

    expect(pagedResponse.status).toBe(200);
    expect(pagedResponse.body.meta).toEqual({ page: 1, limit: 1, total: 1, totalPages: 1 });
    expect(pagedResponse.body.cached).toBe(false);
    expect(pagedResponse.body.items).toHaveLength(1);
    expect(pagedResponse.body.items[0].title).toBe('Todo task');
    expectSafeAssignee(pagedResponse.body.items[0].assignee);
    expectNoSensitiveFields(pagedResponse.body);

    const memberFirst = await request(app).get('/tasks?page=1&limit=10').set(authHeader(memberLogin.accessToken));
    expect(memberFirst.status).toBe(200);
    expect(memberFirst.body.cached).toBe(false);
    expect(memberFirst.body.items).toHaveLength(2);
    expect(memberFirst.body.items.every((task: { assigneeId: string }) => task.assigneeId === memberA.id)).toBe(true);
    expect(memberFirst.body.items.some((task: { title: string }) => task.title === 'Cross tenant task')).toBe(false);

    const memberSecond = await request(app).get('/tasks?page=1&limit=10').set(authHeader(memberLogin.accessToken));
    expect(memberSecond.status).toBe(200);
    expect(memberSecond.body.cached).toBe(true);
    expect((await redis.keys('tasks:list:*')).length).toBeGreaterThan(0);
    expectNoSensitiveFields(memberSecond.body);
  });

  it('never exposes passwordHash or auth internals in detail/create/update/status responses', async () => {
    const org = await createOrganization('secure-org', 'Secure Org');
    const manager = await createUser({ organizationId: org.id, name: 'Manager', email: 'manager@example.com', role: Role.MANAGER });
    const member = await createUser({ organizationId: org.id, name: 'Member', email: 'member@example.com', role: Role.MEMBER });
    const project = await createProject({ organizationId: org.id, createdById: manager.id, name: 'Secure Project' });
    const existingTask = await createTask({ organizationId: org.id, projectId: project.id, createdById: manager.id, updatedById: manager.id, assigneeId: member.id, title: 'Existing task' });

    const managerLogin = await login('secure-org', 'manager@example.com');
    const memberLogin = await login('secure-org', 'member@example.com');

    const detailResponse = await request(app).get(`/tasks/${existingTask.id}`).set(authHeader(managerLogin.accessToken));
    expect(detailResponse.status).toBe(200);
    expectSafeAssignee(detailResponse.body.assignee);
    expectNoSensitiveFields(detailResponse.body);

    const createResponse = await request(app)
      .post('/tasks')
      .set(authHeader(managerLogin.accessToken))
      .send({ projectId: project.id, title: 'Created task', assigneeId: member.id, priority: 'HIGH' });
    expect(createResponse.status).toBe(201);
    expectSafeAssignee(createResponse.body.assignee);
    expectNoSensitiveFields(createResponse.body);

    const updateResponse = await request(app)
      .patch(`/tasks/${existingTask.id}`)
      .set(authHeader(managerLogin.accessToken))
      .send({ title: 'Updated task title' });
    expect(updateResponse.status).toBe(200);
    expectSafeAssignee(updateResponse.body.assignee);
    expectNoSensitiveFields(updateResponse.body);

    const statusResponse = await request(app)
      .patch(`/tasks/${existingTask.id}/status`)
      .set(authHeader(memberLogin.accessToken))
      .send({ status: 'IN_PROGRESS' });
    expect(statusResponse.status).toBe(200);
    expect(statusResponse.body.status).toBe('IN_PROGRESS');
    expectSafeAssignee(statusResponse.body.assignee);
    expectNoSensitiveFields(statusResponse.body);

    const invalidStatusResponse = await request(app)
      .patch(`/tasks/${existingTask.id}/status`)
      .set(authHeader(memberLogin.accessToken))
      .send({ status: 'DONE' });
    expect(invalidStatusResponse.status).toBe(400);
    expect(invalidStatusResponse.body.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('enforces organization isolation on task reads and writes', async () => {
    const orgA = await createOrganization('isolation-a', 'Isolation A');
    const adminA = await createUser({ organizationId: orgA.id, name: 'Admin A', email: 'isolation-admin-a@example.com', role: Role.ADMIN });
    const projectA = await createProject({ organizationId: orgA.id, createdById: adminA.id, name: 'Project A' });
    await createTask({ organizationId: orgA.id, projectId: projectA.id, createdById: adminA.id, updatedById: adminA.id, title: 'Org A Task' });

    const orgB = await createOrganization('isolation-b', 'Isolation B');
    const adminB = await createUser({ organizationId: orgB.id, name: 'Admin B', email: 'isolation-admin-b@example.com', role: Role.ADMIN });
    const projectB = await createProject({ organizationId: orgB.id, createdById: adminB.id, name: 'Project B' });
    const taskB = await createTask({ organizationId: orgB.id, projectId: projectB.id, createdById: adminB.id, updatedById: adminB.id, title: 'Org B Task' });

    const loginA = await login('isolation-a', 'isolation-admin-a@example.com');

    const listResponse = await request(app).get('/tasks').set(authHeader(loginA.accessToken));
    expect(listResponse.status).toBe(200);
    expect(listResponse.body.items.some((task: { id: string }) => task.id === taskB.id)).toBe(false);

    const detailResponse = await request(app).get(`/tasks/${taskB.id}`).set(authHeader(loginA.accessToken));
    expect(detailResponse.status).toBe(404);

    const createResponse = await request(app)
      .post('/tasks')
      .set(authHeader(loginA.accessToken))
      .send({ projectId: projectB.id, title: 'Should fail' });
    expect(createResponse.status).toBe(400);
    expect(createResponse.body.code).toBe('VALIDATION_ERROR');
  });

  it('invalidates assignee-scoped cache when project or user metadata changes', async () => {
    const org = await createOrganization('cache-org', 'Cache Org');
    const admin = await createUser({ organizationId: org.id, name: 'Admin', email: 'cache-admin@example.com', role: Role.ADMIN });
    const member = await createUser({ organizationId: org.id, name: 'Member', email: 'cache-member@example.com', role: Role.MEMBER });
    const project = await createProject({ organizationId: org.id, createdById: admin.id, name: 'Old Project Name' });
    await createTask({ organizationId: org.id, projectId: project.id, createdById: admin.id, updatedById: admin.id, assigneeId: member.id, title: 'Cached task' });

    const adminLogin = await login('cache-org', 'cache-admin@example.com');
    const memberLogin = await login('cache-org', 'cache-member@example.com');

    await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    const cachedResponse = await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    expect(cachedResponse.body.cached).toBe(true);

    const projectUpdate = await request(app)
      .patch(`/projects/${project.id}`)
      .set(authHeader(adminLogin.accessToken))
      .send({ name: 'Renamed Project' });
    expect(projectUpdate.status).toBe(200);

    const afterProjectChange = await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    expect(afterProjectChange.status).toBe(200);
    expect(afterProjectChange.body.cached).toBe(false);
    expect(afterProjectChange.body.items[0].project.name).toBe('Renamed Project');

    await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    const cachedAgain = await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    expect(cachedAgain.body.cached).toBe(true);

    const userUpdate = await request(app)
      .patch(`/users/${member.id}`)
      .set(authHeader(adminLogin.accessToken))
      .send({ name: 'Renamed Member' });
    expect(userUpdate.status).toBe(200);

    const afterUserChange = await request(app).get('/tasks').set(authHeader(memberLogin.accessToken));
    expect(afterUserChange.status).toBe(200);
    expect(afterUserChange.body.cached).toBe(false);
    expect(afterUserChange.body.items[0].assignee.name).toBe('Renamed Member');
    expectNoSensitiveFields(afterUserChange.body);
  });
});
