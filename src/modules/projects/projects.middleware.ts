import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../common/errors/app-error';

export const authorizeLoadedProjectAccess = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const project = req.resources?.project;
  const user = req.user;

  if (!project || !user) {
    return next(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Project authorization context missing'));
  }

  if (project.organizationId !== user.organizationId) {
    return next(new AppError(404, 'NOT_FOUND', 'Project not found'));
  }

  next();
};
