import request from 'supertest';
import { Role } from '@prisma/client';
import { app, mockPrisma, resetMockState, seedUser, signAccessToken } from './helpers/test-app';

describe('analytics integration', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('returns analytics for admins and managers in the current organization', async () => {
    const admin = seedUser({ id: 'admin-1', organizationId: 'org-a', role: Role.ADMIN, name: 'Admin User' });
    mockPrisma.$queryRaw.mockResolvedValue([
      {
        userId: admin.id,
        userName: admin.name,
        overdueTaskCount: 2,
        averageCompletionHours: 12.5,
      },
    ]);

    const accessToken = signAccessToken({
      userId: admin.id,
      organizationId: admin.organizationId,
      role: admin.role,
    });

    const response = await request(app)
      .get('/analytics/tasks')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        userId: 'admin-1',
        userName: 'Admin User',
        overdueTaskCount: 2,
        averageCompletionHours: 12.5,
      },
    ]);
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('blocks members from accessing analytics', async () => {
    const member = seedUser({ id: 'member-1', organizationId: 'org-a', role: Role.MEMBER });
    const accessToken = signAccessToken({
      userId: member.id,
      organizationId: member.organizationId,
      role: member.role,
    });

    const response = await request(app)
      .get('/analytics/tasks')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });
});
