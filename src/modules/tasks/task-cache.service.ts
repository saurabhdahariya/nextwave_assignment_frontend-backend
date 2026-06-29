import { redis } from '../../lib/redis';
import { env } from '../../config/env';

type TaskListCacheParams = {
  organizationId: string;
  assigneeId: string;
  page: number;
  limit: number;
  status?: string;
  priority?: string;
};

export class TaskCacheService {
  constructor(private readonly redisClient = redis) {}

  async getVersion(organizationId: string, assigneeId: string): Promise<number> {
    if (this.redisClient.status !== 'ready') return 1;
    const value = await this.redisClient.get(this.versionKey(organizationId, assigneeId));
    return Number(value ?? '1');
  }

  async get<T>(key: string): Promise<T | null> {
    if (this.redisClient.status !== 'ready') return null;
    const data = await this.redisClient.get(key);
    return data ? (JSON.parse(data) as T) : null;
  }

  async set(key: string, value: unknown): Promise<void> {
    if (this.redisClient.status !== 'ready') return;
    await this.redisClient.set(key, JSON.stringify(value), 'EX', env.REDIS_CACHE_TTL_SECONDS);
  }

  async invalidateAssignee(organizationId: string, assigneeId?: string | null): Promise<void> {
    if (!assigneeId || this.redisClient.status !== 'ready') return;
    await this.redisClient.incr(this.versionKey(organizationId, assigneeId));
  }

  async invalidateAssignees(organizationId: string, assigneeIds: Array<string | null | undefined>): Promise<void> {
    const uniqueAssigneeIds = Array.from(new Set(assigneeIds.filter((assigneeId): assigneeId is string => Boolean(assigneeId))));
    if (uniqueAssigneeIds.length === 0) return;

    await Promise.all(uniqueAssigneeIds.map((assigneeId) => this.invalidateAssignee(organizationId, assigneeId)));
  }

  buildListKey(params: TaskListCacheParams, version: number): string {
    return [
      'tasks:list',
      `org:${params.organizationId}`,
      `assignee:${params.assigneeId}`,
      `v:${version}`,
      `page:${params.page}`,
      `limit:${params.limit}`,
      `status:${params.status ?? 'ALL'}`,
      `priority:${params.priority ?? 'ALL'}`,
    ].join(':');
  }

  private versionKey(organizationId: string, assigneeId: string): string {
    return `tasks:list:version:org:${organizationId}:assignee:${assigneeId}`;
  }
}
