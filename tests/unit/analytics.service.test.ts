import { Prisma } from '@prisma/client';
import { AnalyticsService } from '../../src/modules/analytics/analytics.service';

describe('AnalyticsService', () => {
  it('returns normalized aggregated analytics rows', async () => {
    const queryRaw = jest.fn().mockResolvedValue([
      {
        userId: 'user-1',
        userName: 'Alice',
        overdueTaskCount: '5',
        averageCompletionHours: '18.4',
      },
    ]);

    const service = new AnalyticsService({ $queryRaw: queryRaw } as any);

    const result = await service.getTaskAnalytics('org-a');

    expect(result).toEqual([
      {
        userId: 'user-1',
        userName: 'Alice',
        overdueTaskCount: 5,
        averageCompletionHours: 18.4,
      },
    ]);
    expect(queryRaw).toHaveBeenCalledTimes(1);

    const queryArg = queryRaw.mock.calls[0][0] as Prisma.Sql;
    expect(String(queryArg.values[0])).toBe('org-a');
  });
});
