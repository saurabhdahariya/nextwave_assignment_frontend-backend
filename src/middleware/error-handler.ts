import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, NotBeforeError, TokenExpiredError } from 'jsonwebtoken';
import { ZodError } from 'zod';
import { AppError } from '../common/errors/app-error';

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      status: error.status,
      code: error.code,
      message: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({ status: 400, code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Validation failed' });
    return;
  }

  if (error instanceof TokenExpiredError) {
    res.status(401).json({ status: 401, code: 'UNAUTHORIZED', message: 'Expired token' });
    return;
  }

  if (error instanceof JsonWebTokenError || error instanceof NotBeforeError) {
    res.status(401).json({ status: 401, code: 'UNAUTHORIZED', message: 'Invalid token' });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    res.status(409).json({ status: 409, code: 'CONFLICT', message: 'Resource already exists' });
    return;
  }

  console.error('Unhandled request error', {
    method: req.method,
    path: req.originalUrl,
    userId: req.user?.userId,
    organizationId: req.user?.organizationId,
    error,
  });

  res.status(500).json({ status: 500, code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong' });
};
