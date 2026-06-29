import { NextFunction, Request, Response } from 'express';
import { AppError } from '../common/errors/app-error';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../common/utils/async-handler';

export const loadTask = asyncHandler(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const taskId = String(req.params.id);
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,
      ...(req.user ? { organizationId: req.user.organizationId } : {}),
    },
  });
  if (!task) {
    return next(new AppError(404, 'NOT_FOUND', 'Task not found'));
  }

  req.resources = { ...(req.resources ?? {}), task };
  next();
});

export const loadProject = asyncHandler(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const projectId = String(req.params.id);
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      ...(req.user ? { organizationId: req.user.organizationId } : {}),
    },
  });
  if (!project) {
    return next(new AppError(404, 'NOT_FOUND', 'Project not found'));
  }

  req.resources = { ...(req.resources ?? {}), project };
  next();
});