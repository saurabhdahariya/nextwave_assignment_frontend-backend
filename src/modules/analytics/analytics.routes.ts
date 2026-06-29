import { Role } from '@prisma/client';
import { Router } from 'express';
import { asyncHandler } from '../../common/utils/async-handler';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/authenticate';
import { authorizeRoles } from '../../middleware/authorize';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

const router = Router();
const controller = new AnalyticsController(new AnalyticsService(prisma));

router.use(authenticate, authorizeRoles(Role.ADMIN, Role.MANAGER));
router.get('/tasks', asyncHandler(controller.getTaskAnalytics));

export { router as analyticsRouter };
