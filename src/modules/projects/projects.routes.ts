import { Role } from '@prisma/client';
import { Router } from 'express';
import { asyncHandler } from '../../common/utils/async-handler';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRoles } from '../../middleware/authorize';
import { loadProject } from '../../middleware/resource-loader';
import { validateRequest } from '../../middleware/validate';
import { ProjectsController } from './projects.controller';
import { authorizeLoadedProjectAccess } from './projects.middleware';
import { createProjectSchema, projectIdParamsSchema, updateProjectSchema } from './projects.schema';
import { ProjectsService } from './projects.service';

const router = Router();
const controller = new ProjectsController(new ProjectsService(prisma));

router.use(authenticate);
router.get('/', asyncHandler(controller.list));
router.get('/:id', validateRequest({ params: projectIdParamsSchema }), loadProject, asyncHandler(authorizeLoadedProjectAccess), asyncHandler(controller.getById));
router.post('/', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ body: createProjectSchema }), asyncHandler(controller.create));
router.patch('/:id', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ params: projectIdParamsSchema, body: updateProjectSchema }), loadProject, asyncHandler(authorizeLoadedProjectAccess), asyncHandler(controller.update));
router.delete('/:id', authorizeRoles(Role.ADMIN, Role.MANAGER), validateRequest({ params: projectIdParamsSchema }), loadProject, asyncHandler(authorizeLoadedProjectAccess), asyncHandler(controller.delete));

export { router as projectsRouter };
