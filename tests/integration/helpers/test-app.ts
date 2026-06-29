import { Priority, Role, TaskStatus } from '@prisma/client';

const mockRedis = {
  status: 'end',
  get: jest.fn(),
  set: jest.fn(),
  incr: jest.fn(),
};

const organizations = new Map<string, any>();
const users = new Map<string, any>();
const tasks = new Map<string, any>();
const refreshTokens: any[] = [];

export const mockPrisma: any = {
  organization: {
    findFirst: jest.fn(),
    create: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findFirstOrThrow: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  project: { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn(), updateMany: jest.fn(), deleteMany: jest.fn() },
  task: { findFirst: jest.fn(), findMany: jest.fn(), count: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn(), deleteMany: jest.fn() },
  refreshToken: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  taskStatusHistory: { create: jest.fn() },
  $transaction: jest.fn(),
  $queryRaw: jest.fn(),
};

jest.mock('../../../src/lib/prisma', () => ({ prisma: mockPrisma }));
jest.mock('../../../src/lib/redis', () => ({ redis: mockRedis, connectRedis: jest.fn(), closeRedis: jest.fn() }));

import { app } from '../../../src/app';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../../../src/lib/jwt';

export { app, signAccessToken, signRefreshToken };

export const resetMockState = (): void => {
  organizations.clear();
  users.clear();
  tasks.clear();
  refreshTokens.splice(0, refreshTokens.length);
  jest.clearAllMocks();

  mockPrisma.organization.findFirst.mockImplementation(async ({ where }: any) => {
    return Array.from(organizations.values()).find((organization) => (
      Object.entries(where).every(([key, value]) => organization[key] === value)
    )) ?? null;
  });
  mockPrisma.organization.create.mockImplementation(async ({ data }: any) => {
    const organization = {
      id: data.id ?? `org-${organizations.size + 1}`,
      name: data.name,
      slug: data.slug,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    organizations.set(organization.id, organization);
    return organization;
  });

  mockPrisma.user.findUnique.mockImplementation(async ({ where }: any) => {
    return Array.from(users.values()).find((user) => user.email === where.email) ?? null;
  });
  mockPrisma.user.findFirst.mockImplementation(async ({ where }: any) => {
    return Array.from(users.values()).find((user) => {
      if (where.organization?.slug) {
        const organization = organizations.get(user.organizationId);
        if (!organization || organization.slug !== where.organization.slug) {
          return false;
        }
      }

      return Object.entries(where)
        .filter(([key]) => key !== 'organization')
        .every(([key, value]) => user[key] === value);
    }) ?? null;
  });
  mockPrisma.user.findFirstOrThrow.mockImplementation(async (args: any) => {
    const user = await mockPrisma.user.findFirst(args);
    if (!user) throw new Error('User not found');
    return user;
  });

  mockPrisma.task.findFirst.mockImplementation(async ({ where }: any) => {
    const task = tasks.get(where.id);
    if (!task) return null;
    return task.organizationId === where.organizationId ? { ...task } : null;
  });
  mockPrisma.task.update.mockImplementation(async ({ where, data }: any) => {
    const task = tasks.get(where.id);
    if (!task) return null;
    Object.assign(task, data, { updatedAt: new Date('2026-01-02T00:00:00.000Z') });
    return task;
  });
  mockPrisma.task.updateMany.mockImplementation(async ({ where, data }: any) => {
    let count = 0;
    for (const task of tasks.values()) {
      const matches = Object.entries(where).every(([key, value]) => task[key] === value);
      if (matches) {
        Object.assign(task, data, { updatedAt: new Date('2026-01-02T00:00:00.000Z') });
        count += 1;
      }
    }
    return { count };
  });
  mockPrisma.taskStatusHistory.create.mockResolvedValue({});

  mockPrisma.refreshToken.findFirst.mockImplementation(async ({ where }: any) => {
    return refreshTokens.find((token) => (
      token.jti === where.jti
      && token.userId === where.userId
      && token.user.organizationId === where.user.organizationId
    )) ?? null;
  });
  mockPrisma.refreshToken.create.mockImplementation(async ({ data }: any) => {
    const token = { id: `rt-${refreshTokens.length + 1}`, ...data, revokedAt: null, createdAt: new Date(), user: users.get(data.userId) };
    refreshTokens.push(token);
    return token;
  });
  mockPrisma.refreshToken.update.mockImplementation(async ({ where, data }: any) => {
    const token = refreshTokens.find((t) => t.id === where.id);
    if (!token) return null;
    Object.assign(token, data);
    return token;
  });
  mockPrisma.refreshToken.updateMany.mockImplementation(async ({ where, data }: any) => {
    let count = 0;
    for (const token of refreshTokens) {
      const matches = Object.entries(where).every(([key, value]) => token[key] === value);
      if (matches) {
        Object.assign(token, data);
        count += 1;
      }
    }
    return { count };
  });

  mockPrisma.$queryRaw.mockResolvedValue([]);

  mockPrisma.$transaction.mockImplementation(async (input: any) => {
    if (typeof input === 'function') {
      return input({ refreshToken: mockPrisma.refreshToken, task: mockPrisma.task, taskStatusHistory: mockPrisma.taskStatusHistory });
    }
    return Promise.all(input);
  });
};

export const seedUser = (overrides: Partial<any> = {}) => {
  const organizationId = overrides.organizationId ?? 'org-a';
  if (!organizations.has(organizationId)) {
    organizations.set(organizationId, {
      id: organizationId,
      name: overrides.organizationName ?? organizationId,
      slug: overrides.organizationSlug ?? organizationId,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
  }

  const user = {
    id: overrides.id ?? `user-${users.size + 1}`,
    organizationId,
    name: overrides.name ?? 'Test User',
    email: overrides.email ?? `user-${users.size + 1}@example.com`,
    passwordHash: overrides.passwordHash ?? 'hash',
    role: overrides.role ?? Role.MEMBER,
    isActive: overrides.isActive ?? true,
    createdAt: overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: overrides.updatedAt ?? new Date('2026-01-01T00:00:00.000Z'),
  };
  users.set(user.id, user);
  return user;
};

export const seedTask = (overrides: Partial<any> = {}) => {
  const task = {
    id: overrides.id ?? `task-${tasks.size + 1}`,
    organizationId: overrides.organizationId ?? 'org-a',
    projectId: overrides.projectId ?? 'project-1',
    title: overrides.title ?? 'Task',
    description: overrides.description ?? null,
    priority: overrides.priority ?? Priority.MEDIUM,
    status: overrides.status ?? TaskStatus.TODO,
    assigneeId: overrides.assigneeId ?? null,
    createdById: overrides.createdById ?? 'creator-1',
    updatedById: overrides.updatedById ?? 'updater-1',
    dueDate: overrides.dueDate ?? null,
    completedAt: overrides.completedAt ?? null,
    lastActiveStatus: overrides.lastActiveStatus ?? null,
    createdAt: overrides.createdAt ?? new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: overrides.updatedAt ?? new Date('2026-01-01T00:00:00.000Z'),
    project: overrides.project ?? { id: 'project-1', organizationId: overrides.organizationId ?? 'org-a', name: 'Project', createdById: 'creator-1', createdAt: new Date(), updatedAt: new Date() },
    assignee: overrides.assignee ?? (overrides.assigneeId ? users.get(overrides.assigneeId) ?? null : null),
    statusHistory: overrides.statusHistory ?? [],
  };
  tasks.set(task.id, task);
  return task;
};

export const seedRefreshToken = (tokenValue: string, user: any, revokedAt: Date | null = null) => {
  const payload = verifyRefreshToken(tokenValue);
  const record = { id: `rt-${refreshTokens.length + 1}`, userId: user.id, familyId: payload.familyId, jti: payload.jti, tokenHash: hashToken(tokenValue), expiresAt: new Date(Date.now() + 60_000), revokedAt, replacedByTokenId: null, createdAt: new Date(), user };
  refreshTokens.push(record);
  return record;
};
