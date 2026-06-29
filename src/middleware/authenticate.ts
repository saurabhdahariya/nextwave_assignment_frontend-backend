import { NextFunction, Request, Response } from 'express';
import { AppError } from '../common/errors/app-error';
import { verifyAccessToken } from '../lib/jwt';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header'));
  }

  try {
    const token = header.slice(7);
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access') {
      return next(new AppError(401, 'UNAUTHORIZED', 'Invalid access token'));
    }

    req.user = {
      userId: payload.userId,
      organizationId: payload.organizationId,
      role: payload.role,
    };
    next();
  } catch {
    next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired access token'));
  }
};
