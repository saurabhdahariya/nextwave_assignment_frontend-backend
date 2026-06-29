import { Role } from '@prisma/client';
import { Router } from 'express';
import { asyncHandler } from '../../common/utils/async-handler';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRoles } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validate';
import { UsersController } from './users.controller';
import { createUserSchema, updateUserSchema, userIdParamsSchema } from './users.schema';
import { UsersService } from './users.service';

const router = Router();
const controller = new UsersController(new UsersService(prisma));

router.use(authenticate);
router.get('/assignable', authorizeRoles(Role.ADMIN, Role.MANAGER), asyncHandler(controller.list));
router.get('/', authorizeRoles(Role.ADMIN), asyncHandler(controller.list));
router.get('/:id', authorizeRoles(Role.ADMIN), validateRequest({ params: userIdParamsSchema }), asyncHandler(controller.getById));
router.post('/', authorizeRoles(Role.ADMIN), validateRequest({ body: createUserSchema }), asyncHandler(controller.create));
router.patch('/:id', authorizeRoles(Role.ADMIN), validateRequest({ params: userIdParamsSchema, body: updateUserSchema }), asyncHandler(controller.update));
router.delete('/:id', authorizeRoles(Role.ADMIN), validateRequest({ params: userIdParamsSchema }), asyncHandler(controller.deactivate));

export { router as usersRouter };
