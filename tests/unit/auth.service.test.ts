import { Role } from '@prisma/client';
import { AuthService } from '../../src/modules/auth/auth.service';
import { hashToken } from '../../src/lib/jwt';

describe('AuthService refresh rotation', () => {
  it('rotates refresh tokens and issues a new access token', async () => {
    const now = new Date(Date.now() + 60_000);
    const refreshTokenCreate = jest.fn().mockResolvedValue({ id: 'new-db-token-id' });
    const refreshTokenUpdate = jest.fn().mockResolvedValue({ id: 'db-token-id' });
    const refreshTokenUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      refreshToken: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'db-token-id',
          userId: 'user-1',
          familyId: 'family-1',
          jti: 'old-jti',
          tokenHash: hashToken('valid-refresh-token'),
          expiresAt: now,
          revokedAt: null,
          user: { id: 'user-1', organizationId: 'org-1', role: Role.ADMIN, isActive: true },
        }),
      },
      $transaction: jest.fn(async (callback) => callback({ refreshToken: { create: refreshTokenCreate, update: refreshTokenUpdate, updateMany: refreshTokenUpdateMany } })),
    } as any;

    const verifyRefreshTokenSpy = jest.spyOn(require('../../src/lib/jwt'), 'verifyRefreshToken').mockReturnValue({
      sub: 'user-1',
      organizationId: 'org-1',
      role: Role.ADMIN,
      type: 'refresh',
      jti: 'old-jti',
      familyId: 'family-1',
    });
    const signRefreshTokenSpy = jest.spyOn(require('../../src/lib/jwt'), 'signRefreshToken').mockReturnValue('new-refresh-token');
    const signAccessTokenSpy = jest.spyOn(require('../../src/lib/jwt'), 'signAccessToken').mockReturnValue('new-access-token');

    const service = new AuthService(prisma);
    const result = await service.refresh('valid-refresh-token');

    expect(result).toEqual({
      message: 'Token refreshed successfully',
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    expect(refreshTokenCreate).toHaveBeenCalled();
    expect(refreshTokenUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'db-token-id' } }));

    verifyRefreshTokenSpy.mockRestore();
    signRefreshTokenSpy.mockRestore();
    signAccessTokenSpy.mockRestore();
  });

  it('revokes the whole family when a revoked token is replayed', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      refreshToken: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'db-token-id',
          userId: 'user-1',
          familyId: 'family-1',
          tokenHash: hashToken('replayed-token'),
          expiresAt: new Date(Date.now() + 60_000),
          revokedAt: new Date(),
          user: { id: 'user-1', organizationId: 'org-1', role: Role.ADMIN, isActive: true },
        }),
        updateMany,
      },
    } as any;

    const verifyRefreshTokenSpy = jest.spyOn(require('../../src/lib/jwt'), 'verifyRefreshToken').mockReturnValue({
      sub: 'user-1',
      organizationId: 'org-1',
      role: Role.ADMIN,
      type: 'refresh',
      jti: 'old-jti',
      familyId: 'family-1',
    });

    const service = new AuthService(prisma);

    await expect(service.refresh('replayed-token')).rejects.toMatchObject({ code: 'UNAUTHORIZED', message: 'Revoked refresh token' });
    expect(updateMany).toHaveBeenCalledWith({ where: { familyId: 'family-1', revokedAt: null }, data: { revokedAt: expect.any(Date) } });

    verifyRefreshTokenSpy.mockRestore();
  });
});
