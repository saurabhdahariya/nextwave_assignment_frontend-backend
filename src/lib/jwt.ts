import crypto from 'crypto';
import jwt, { JsonWebTokenError, JwtPayload, SignOptions, VerifyOptions } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { AccessTokenPayload, AuthUser, RefreshTokenPayload } from '../common/types/auth';

const signingOptions: Pick<SignOptions, 'issuer' | 'audience' | 'algorithm'> = {
  issuer: env.JWT_ISSUER,
  audience: env.JWT_AUDIENCE,
  algorithm: 'HS256',
};

const verifyOptions: VerifyOptions = {
  issuer: env.JWT_ISSUER,
  audience: env.JWT_AUDIENCE,
  algorithms: ['HS256'],
};

const isRole = (value: unknown): value is Role => value === 'ADMIN' || value === 'MANAGER' || value === 'MEMBER';

export const signAccessToken = (user: AuthUser): string => {
  const payload: AccessTokenPayload = { ...user, type: 'access' };
  const options: SignOptions = { ...signingOptions, expiresIn: `${env.ACCESS_TOKEN_TTL_MINUTES}m`, subject: user.userId };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
};

type RefreshSeed = AuthUser & { jti: string; familyId: string };

export const signRefreshToken = (seed: RefreshSeed): string => {
  const payload: Omit<RefreshTokenPayload, 'sub'> = {
    organizationId: seed.organizationId,
    role: seed.role,
    type: 'refresh',
    jti: seed.jti,
    familyId: seed.familyId,
  };
  const options: SignOptions = { ...signingOptions, expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d`, subject: seed.userId };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, verifyOptions) as JwtPayload & Partial<AccessTokenPayload>;

  if (decoded.type !== 'access' || typeof decoded.userId !== 'string' || typeof decoded.organizationId !== 'string' || !isRole(decoded.role)) {
    throw new JsonWebTokenError('Invalid access token payload');
  }

  return {
    userId: decoded.userId,
    organizationId: decoded.organizationId,
    role: decoded.role,
    type: 'access',
  };
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, verifyOptions) as JwtPayload & Partial<RefreshTokenPayload>;

  if (
    decoded.type !== 'refresh'
    || typeof decoded.sub !== 'string'
    || typeof decoded.organizationId !== 'string'
    || typeof decoded.jti !== 'string'
    || typeof decoded.familyId !== 'string'
    || !isRole(decoded.role)
  ) {
    throw new JsonWebTokenError('Invalid refresh token payload');
  }

  return {
    sub: decoded.sub,
    organizationId: decoded.organizationId,
    role: decoded.role,
    type: 'refresh',
    jti: decoded.jti,
    familyId: decoded.familyId,
  };
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};
