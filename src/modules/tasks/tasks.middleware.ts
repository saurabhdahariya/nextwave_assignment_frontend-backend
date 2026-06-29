import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../common/errors/app-error';

export const restrictTaskListForMember = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  if (req.user?.role === Role.MEMBER) {
    Object.defineProperty(req, 'query', {
      value: { ...req.query, assigneeId: req.user.userId },
      writable: true,
      configurable: true,
      enumerable: true,
    });
  }
  next();
};

export const authorizeLoadedTaskRead = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const task = req.resources?.task;
  const user = req.user;

  if (!task || !user) {
    return next(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Task authorization context missing'));
  }

  if (task.organizationId !== user.organizationId) {
    return next(new AppError(404, 'NOT_FOUND', 'Task not found'));
  }

  if (user.role === Role.MEMBER && task.assigneeId !== user.userId) {
    return next(new AppError(403, 'FORBIDDEN', 'You can only access tasks assigned to you'));
  }

  next();
};

export const authorizeLoadedTaskStatusUpdate = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const task = req.resources?.task;
  const user = req.user;

  if (!task || !user) {
    return next(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Task authorization context missing'));
  }

  if (task.organizationId !== user.organizationId) {
    return next(new AppError(404, 'NOT_FOUND', 'Task not found'));
  }

  const privilegedRoles: Role[] = [Role.ADMIN, Role.MANAGER];
  if (!privilegedRoles.includes(user.role) && task.assigneeId !== user.userId) {
    return next(new AppError(403, 'FORBIDDEN', 'Only the assignee or a manager can advance task status'));
  }

  next();
};
