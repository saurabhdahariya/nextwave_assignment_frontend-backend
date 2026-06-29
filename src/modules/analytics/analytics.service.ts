import { Prisma, PrismaClient } from '@prisma/client';

export type TaskAnalyticsRow = {
  userId: string;
  userName: string;
  overdueTaskCount: number;
  averageCompletionHours: number;
};

export class AnalyticsService {
  constructor(private readonly prisma: PrismaClient) {}

  async getTaskAnalytics(organizationId: string): Promise<TaskAnalyticsRow[]> {
    const rows = await this.prisma.$queryRaw<TaskAnalyticsRow[]>(Prisma.sql`
      SELECT
        u.id AS "userId",
        u.name AS "userName",
        COUNT(t.id) FILTER (
          WHERE t."dueDate" IS NOT NULL
            AND t."dueDate" < NOW()
            AND t.status <> 'DONE'
        )::int AS "overdueTaskCount",
        COALESCE(
          ROUND(
            AVG(EXTRACT(EPOCH FROM (t."completedAt" - t."createdAt")) / 3600)::numeric
            FILTER (WHERE t."completedAt" IS NOT NULL),
            1
          ),
          0
        )::double precision AS "averageCompletionHours"
      FROM "User" u
      LEFT JOIN "Task" t
        ON t."assigneeId" = u.id
       AND t."organizationId" = u."organizationId"
      WHERE u."organizationId" = ${organizationId}
      GROUP BY u.id, u.name
      ORDER BY u.name ASC
    `);

    return rows.map((row) => ({
      userId: row.userId,
      userName: row.userName,
      overdueTaskCount: Number(row.overdueTaskCount),
      averageCompletionHours: Number(row.averageCompletionHours),
    }));
  }
}
