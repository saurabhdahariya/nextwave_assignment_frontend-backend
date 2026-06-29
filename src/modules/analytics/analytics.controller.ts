import { Request, Response } from 'express';
import { AnalyticsService } from './analytics.service';

export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  getTaskAnalytics = async (req: Request, res: Response): Promise<void> => {
    const analytics = await this.analyticsService.getTaskAnalytics(req.user!.organizationId);
    res.status(200).json(analytics);
  };
}
