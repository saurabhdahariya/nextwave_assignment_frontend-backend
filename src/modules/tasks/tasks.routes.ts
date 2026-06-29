import { Role } from '@prisma/client';
import { Router } from 'express';
import { asyncHandler } from '../../common/utils/async-handler';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRoles } from '../../middleware/authorize';
import { loadTask } from '../../middleware/resource-loader';
import { validateRequest } from '../../middleware/validate';
import { TaskCacheService } from './task-cache.service';
import { TasksController } from './tasks.controller';
import { authorizeLoadedTaskRead, authorizeLoadedTaskStatusUpdate, restrictTaskListForMember } from './tasks.middleware';
import { createTaskSchema, listTasksQuerySchema, taskIdParamsSchema, updateTaskSchema, updateTaskStatusSchema } from './tasks.schema';
import { TasksService } from './tasks.service';

const router = Router();
const controller = new TasksController(new TasksService(prisma, new TaskCacheService()));

router.use(authenticate);
router.get('/', asyncHandler(restrictTaskListForMember), validateRequest({ query: listTasksQuerySchema }), asyncHandler(controller.list));
router.get('/:id', validateRequest({ params: taskIdParamsSchema }), loadTask, asyncHandler(authorizeLoadedTaskRead), asyncHandler(controller.getById));
router.post('/', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ body: createTaskSchema }), asyncHandler(controller.create));
router.patch('/:id', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ params: taskIdParamsSchema, body: updateTaskSchema }), loadTask, asyncHandler(authorizeLoadedTaskRead), asyncHandler(controller.update));
router.patch('/:id/status', validateRequest({ params: taskIdParamsSchema, body: updateTaskStatusSchema }), loadTask, asyncHandler(authorizeLoadedTaskStatusUpdate), asyncHandler(controller.updateStatus));
router.delete('/:id', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ params: taskIdParamsSchema }), loadTask, asyncHandler(authorizeLoadedTaskRead), asyncHandler(controller.delete));

export { router as tasksRouter };
