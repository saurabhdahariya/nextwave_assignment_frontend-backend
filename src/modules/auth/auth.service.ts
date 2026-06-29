import { PrismaClient, Role } from '@prisma/client';
import { randomUUID } from 'crypto';
import { JsonWebTokenError, NotBeforeError, TokenExpiredError } from 'jsonwebtoken';
import { env } from '../../config/env';
import { addDays } from '../tasks/task.utils';
import { AppError } from '../../common/errors/app-error';
import { comparePassword, hashPassword } from '../../common/utils/password';
import { hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../../lib/jwt';
import { AuthUser } from '../../common/types/auth';
import { LoginInput, RegisterInput } from './auth.schema';

const publicUserSelect = {
  id: true,
  organizationId: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterInput) {
    const passwordHash = await hashPassword(input.password);

    const result = await this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: {
          name: input.organizationName,
          slug: input.organizationSlug,
        },
      });
      const user = await tx.user.create({
        data: {
          organizationId: organization.id,
          name: input.name,
          email: input.email,
          passwordHash,
          role: Role.ADMIN,
        },
        select: publicUserSelect,
      });

      const tokens = await this.issueTokenPair(tx, {
        userId: user.id,
        organizationId: user.organizationId,
        role: user.role,
      });

      return { user, tokens };
    });

    return {
      message: 'Registration successful',
      user: result.user,
      ...result.tokens,
    };
  }

  async login(input: LoginInput) {
    const user = await this.prisma.user.findFirst({
      where: {
        email: input.email,
        organization: { slug: input.organizationSlug },
      },
    });
    if (!user || !(await comparePassword(input.password, user.passwordHash))) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid organization, email, or password');
    }

    if (!user.isActive) {
      throw new AppError(401, 'UNAUTHORIZED', 'User account is inactive');
    }

    const publicUser = await this.prisma.user.findFirstOrThrow({
      where: { id: user.id, organizationId: user.organizationId },
      select: publicUserSelect,
    });

    const tokens = await this.issueTokenPair(this.prisma, {
      userId: user.id,
      organizationId: user.organizationId,
      role: user.role,
    });

    return {
      message: 'Login successful',
      user: publicUser,
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const payload = this.parseRefreshToken(refreshToken);
    const existing = await this.prisma.refreshToken.findFirst({
      where: {
        jti: payload.jti,
        userId: payload.sub,
        user: { organizationId: payload.organizationId },
      },
      include: { user: true },
    });

    if (!existing) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }

    if (existing.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      throw new AppError(401, 'UNAUTHORIZED', 'Revoked refresh token');
    }

    if (existing.expiresAt <= new Date()) {
      throw new AppError(401, 'UNAUTHORIZED', 'Expired refresh token');
    }

    if (existing.tokenHash !== hashToken(refreshToken)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }

    if (!existing.user.isActive) {
      throw new AppError(401, 'UNAUTHORIZED', 'User account is inactive');
    }

    const authUser: AuthUser = {
      userId: existing.user.id,
      organizationId: existing.user.organizationId,
      role: existing.user.role,
    };

    const tokens = await this.prisma.$transaction(async (tx) => {
      const rotated = await this.issueTokenPair(tx, authUser, existing.familyId);
      await tx.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date(), replacedByTokenId: rotated.refreshTokenId },
      });
      return rotated;
    });

    return {
      message: 'Token refreshed successfully',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async logout(refreshToken: string) {
    const payload = this.parseRefreshToken(refreshToken);
    const existing = await this.prisma.refreshToken.findFirst({
      where: {
        jti: payload.jti,
        userId: payload.sub,
        user: { organizationId: payload.organizationId },
      },
    });

    if (!existing) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }

    if (existing.revokedAt) {
      throw new AppError(401, 'UNAUTHORIZED', 'Revoked refresh token');
    }

    if (existing.tokenHash !== hashToken(refreshToken)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    return { message: 'Logout successful' };
  }

  async me(userId: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, organizationId },
      select: publicUserSelect,
    });

    if (!user) {
      throw new AppError(404, 'NOT_FOUND', 'User not found');
    }

    return user;
  }

  private async issueTokenPair(
    db: Pick<PrismaClient, 'refreshToken'>,
    user: AuthUser,
    familyId?: string,
  ) {
    const effectiveFamilyId = familyId ?? randomUUID();
    const jti = randomUUID();
    const refreshToken = signRefreshToken({ ...user, jti, familyId: effectiveFamilyId });
    const refreshTokenRecord = await db.refreshToken.create({
      data: {
        userId: user.userId,
        familyId: effectiveFamilyId,
        jti,
        tokenHash: hashToken(refreshToken),
        expiresAt: addDays(new Date(), env.REFRESH_TOKEN_TTL_DAYS),
      },
    });

    return {
      accessToken: signAccessToken(user),
      refreshToken,
      refreshTokenId: refreshTokenRecord.id,
    };
  }

  private parseRefreshToken(refreshToken: string) {
    try {
      return verifyRefreshToken(refreshToken);
    } catch (error) {
      if (error instanceof TokenExpiredError) {
        throw new AppError(401, 'UNAUTHORIZED', 'Expired refresh token');
      }

      if (error instanceof JsonWebTokenError || error instanceof NotBeforeError) {
        throw new AppError(401, 'UNAUTHORIZED', 'Invalid refresh token');
      }

      throw error;
    }
  }
}
