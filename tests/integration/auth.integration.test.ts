import request from 'supertest';
import bcrypt from 'bcrypt';
import { Role } from '@prisma/client';
import { app, resetMockState, seedRefreshToken, seedUser, signRefreshToken } from './helpers/test-app';

describe('auth integration', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('authenticates users by organization slug so the same email can exist in different organizations', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    seedUser({ id: 'admin-org-a', organizationId: 'org-a', organizationSlug: 'acme', role: Role.ADMIN, email: 'shared@example.com', passwordHash });
    seedUser({ id: 'admin-org-b', organizationId: 'org-b', organizationSlug: 'globex', role: Role.ADMIN, email: 'shared@example.com', passwordHash });

    const acmeLogin = await request(app)
      .post('/auth/login')
      .send({ organizationSlug: 'acme', email: 'shared@example.com', password: 'Password123!' });

    expect(acmeLogin.status).toBe(200);
    expect(acmeLogin.body.user.organizationId).toBe('org-a');

    const globexLogin = await request(app)
      .post('/auth/login')
      .send({ organizationSlug: 'globex', email: 'shared@example.com', password: 'Password123!' });

    expect(globexLogin.status).toBe(200);
    expect(globexLogin.body.user.organizationId).toBe('org-b');

    const wrongOrgLogin = await request(app)
      .post('/auth/login')
      .send({ organizationSlug: 'unknown-org', email: 'shared@example.com', password: 'Password123!' });

    expect(wrongOrgLogin.status).toBe(401);
    expect(wrongOrgLogin.body).toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid organization, email, or password',
    });
  });

  it('rotates refresh tokens, rejects the old token, and accepts the rotated token', async () => {
    const user = seedUser({ id: 'admin-1', organizationId: 'org-a', role: Role.ADMIN, email: 'admin@example.com' });
    const initialRefreshToken = signRefreshToken({
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
      jti: 'initial-jti',
      familyId: 'family-1',
    });
    seedRefreshToken(initialRefreshToken, user);

    const firstRefresh = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: initialRefreshToken });

    expect(firstRefresh.status).toBe(200);
    expect(firstRefresh.body.message).toBe('Token refreshed successfully');
    expect(firstRefresh.body.refreshToken).toBeDefined();
    expect(firstRefresh.body.refreshToken).not.toBe(initialRefreshToken);

    const rotatedRefreshToken = firstRefresh.body.refreshToken as string;

    const secondRefresh = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: rotatedRefreshToken });

    expect(secondRefresh.status).toBe(200);
    expect(secondRefresh.body.refreshToken).toBeDefined();
    expect(secondRefresh.body.refreshToken).not.toBe(rotatedRefreshToken);

    const replayAttempt = await request(app)
      .post('/auth/refresh')
      .send({ refreshToken: initialRefreshToken });

    expect(replayAttempt.status).toBe(401);
    expect(replayAttempt.body).toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Revoked refresh token',
    });
  });
});
