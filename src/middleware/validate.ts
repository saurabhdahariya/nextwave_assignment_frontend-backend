import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodType } from 'zod';
import { AppError } from '../common/errors/app-error';

type Schemas = {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
};

export const validateRequest = ({ body, query, params }: Schemas) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (body) req.body = body.parse(req.body);
      if (query) {
        const parsedQuery = query.parse(req.query) as Record<string, unknown>;
        Object.defineProperty(req, 'query', {
          value: parsedQuery,
          writable: true,
          configurable: true,
          enumerable: true,
        });
      }
      if (params) req.params = params.parse(req.params) as Request['params'];
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.issues[0]?.message ?? 'Validation failed';
        return next(new AppError(400, 'VALIDATION_ERROR', message, error.flatten()));
      }
      next(error);
    }
  };
};
