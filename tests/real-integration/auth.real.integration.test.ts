import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import {
  connectIntegrationServices,
  disconnectIntegrationServices,
  expectNoSensitiveFields,
  resetIntegrationState,
  TEST_PASSWORD,
} from './helpers/runtime';

describe('real auth integration', () => {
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

  it('rotates refresh tokens using the real database', async () => {
    const registerResponse = await request(app).post('/auth/register').send({
      organizationName: 'Refresh Org',
      organizationSlug: 'refresh-org',
      name: 'Admin User',
      email: 'refresh-admin@example.com',
      password: TEST_PASSWORD,
    });

    expect(registerResponse.status).toBe(201);
    expectNoSensitiveFields(registerResponse.body);

    const initialRefreshToken = registerResponse.body.refreshToken as string;

    const firstRefresh = await request(app).post('/auth/refresh').send({ refreshToken: initialRefreshToken });
    expect(firstRefresh.status).toBe(200);
    expect(firstRefresh.body.refreshToken).toBeDefined();
    expect(firstRefresh.body.refreshToken).not.toBe(initialRefreshToken);

    const secondRefresh = await request(app).post('/auth/refresh').send({ refreshToken: firstRefresh.body.refreshToken });
    expect(secondRefresh.status).toBe(200);
    expect(secondRefresh.body.refreshToken).toBeDefined();
    expect(secondRefresh.body.refreshToken).not.toBe(firstRefresh.body.refreshToken);

    const replayAttempt = await request(app).post('/auth/refresh').send({ refreshToken: initialRefreshToken });
    expect(replayAttempt.status).toBe(401);
    expect(replayAttempt.body.message).toBe('Revoked refresh token');

    const refreshTokenRecords = await prisma.refreshToken.findMany();
    expect(refreshTokenRecords.length).toBeGreaterThanOrEqual(3);
    expect(refreshTokenRecords.some((token) => token.revokedAt !== null)).toBe(true);
  });
});