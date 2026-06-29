import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { EventsController } from './events.controller';

const router = Router();
const controller = new EventsController();

router.get('/', authenticate, controller.stream);

export { router as eventsRouter };
