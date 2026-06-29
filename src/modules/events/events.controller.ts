import { Request, Response } from 'express';
import { eventsBroker } from './events.broker';
import { AppError } from '../../common/errors/app-error';

export class EventsController {
  stream = (req: Request, res: Response): void => {
    try {
      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();
      res.write(': connected\n\n');

      const cleanup = eventsBroker.subscribe(req.user!.organizationId, res);
      req.on('close', cleanup);
      res.on('close', cleanup);
      res.on('error', cleanup);
    } catch (error) {
      if (!res.headersSent) {
        res.status(500).json(new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to establish event stream'));
      } else {
        res.end();
      }
    }
  };
}
