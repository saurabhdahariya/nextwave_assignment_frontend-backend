import { Role } from '@prisma/client';

export type AuthUser = {
  userId: string;
  organizationId: string;
  role: Role;
};

export type AccessTokenPayload = AuthUser & {
  type: 'access';
};

export type RefreshTokenPayload = {
  sub: string;
  organizationId: string;
  role: Role;
  type: 'refresh';
  jti: string;
  familyId: string;
};
