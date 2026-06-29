import { Router } from 'express';
import { asyncHandler } from '../../common/utils/async-handler';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { validateRequest } from '../../middleware/validate';
import { AuthController } from './auth.controller';
import { loginSchema, refreshSchema, registerSchema } from './auth.schema';
import { AuthService } from './auth.service';

const router = Router();
const controller = new AuthController(new AuthService(prisma));

router.post('/register', validateRequest({ body: registerSchema }), asyncHandler(controller.register));
router.post('/login', validateRequest({ body: loginSchema }), asyncHandler(controller.login));
router.post('/refresh', validateRequest({ body: refreshSchema }), asyncHandler(controller.refresh));
router.post('/logout', validateRequest({ body: refreshSchema }), asyncHandler(controller.logout));
router.get('/me', authenticate, asyncHandler(controller.me));

export { router as authRouter };

