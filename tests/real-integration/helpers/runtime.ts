import bcrypt from 'bcrypt';
import request from 'supertest';
import { Priority, Role, TaskStatus } from '@prisma/client';
import { app } from '../../../src/app';
import { prisma } from '../../../src/lib/prisma';
import { closeRedis, connectRedis, redis } from '../../../src/lib/redis';

export const TEST_PASSWORD = 'Password123!';

export const connectIntegrationServices = async () => {
  await prisma.$connect();
  await connectRedis();
};

export const disconnectIntegrationServices = async () => {
  await prisma.$disconnect();
  await closeRedis();
};

export const resetIntegrationState = async () => {
  await prisma.taskStatusHistory.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  if (redis.status === 'ready') {
    await redis.flushdb();
  }
};

export const expectNoSensitiveFields = (payload: unknown) => {
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain('passwordHash');
  expect(serialized).not.toContain('refreshTokens');
  expect(serialized).not.toContain('tokenHash');
};

export const expectSafeAssignee = (assignee: Record<string, unknown> | null | undefined) => {
  expect(assignee).toBeTruthy();
  expect(assignee).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String), email: expect.any(String), role: expect.any(String) }));
  expect(Object.keys(assignee ?? {}).sort()).toEqual(['email', 'id', 'name', 'role']);
};

export const createOrganization = async (slug: string, name = slug) => {
  return prisma.organization.create({ data: { slug, name } });
};

export const createUser = async (input: { organizationId: string; name: string; email: string; role: Role; isActive?: boolean }) => {
  return prisma.user.create({
    data: {
      organizationId: input.organizationId,
      name: input.name,
      email: input.email,
      role: input.role,
      isActive: input.isActive ?? true,
      passwordHash: await bcrypt.hash(TEST_PASSWORD, 10),
    },
  });
};

export const createProject = async (input: { organizationId: string; createdById: string; name: string; description?: string }) => {
  return prisma.project.create({ data: input });
};

export const createTask = async (input: {
  organizationId: string;
  projectId: string;
  createdById: string;
  updatedById: string;
  assigneeId?: string | null;
  title: string;
  description?: string | null;
  priority?: Priority;
  status?: TaskStatus;
  dueDate?: Date | null;
}) => {
  const status = input.status ?? TaskStatus.TODO;
  return prisma.task.create({
    data: {
      organizationId: input.organizationId,
      projectId: input.projectId,
      createdById: input.createdById,
      updatedById: input.updatedById,
      assigneeId: input.assigneeId ?? null,
      title: input.title,
      description: input.description ?? null,
      priority: input.priority ?? Priority.MEDIUM,
      status,
      dueDate: input.dueDate ?? null,
      statusHistory: {
        create: {
          fromStatus: null,
          toStatus: status,
          changedById: input.updatedById,
        },
      },
    },
  });
};

export const login = async (organizationSlug: string, email: string) => {
  const response = await request(app).post('/auth/login').send({ organizationSlug, email, password: TEST_PASSWORD });
  expect(response.status).toBe(200);
  return response.body as { accessToken: string; refreshToken: string; user: { id: string } };
};

export const authHeader = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });
