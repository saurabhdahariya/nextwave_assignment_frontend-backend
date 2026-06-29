import { PrismaClient, TaskStatus } from '@prisma/client';
import { AppError } from '../../common/errors/app-error';
import { taskDetailResponseSelect, taskResponseSelect } from '../../common/db/task-response-select';
import { buildPaginationMeta } from '../../common/utils/pagination';
import { AuthUser } from '../../common/types/auth';
import { eventsBroker } from '../events/events.broker';
import { canTransitionTaskStatus, isActiveTaskStatus } from './task-status.policy';
import { TaskCacheService } from './task-cache.service';
import { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schema';

export class TasksService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly cacheService: TaskCacheService,
  ) {}

  async create(actor: AuthUser, input: CreateTaskInput) {
    await this.ensureProjectInOrganization(input.projectId, actor.organizationId);
    await this.ensureAssigneeInOrganization(actor.organizationId, input.assigneeId);

    const task = await this.prisma.task.create({
      data: {
        organizationId: actor.organizationId,
        projectId: input.projectId,
        title: input.title,
        description: input.description,
        priority: input.priority,
        assigneeId: input.assigneeId,
        dueDate: input.dueDate,
        createdById: actor.userId,
        updatedById: actor.userId,
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: TaskStatus.TODO,
            changedById: actor.userId,
          },
        },
      },
      select: taskResponseSelect,
    });

    await this.cacheService.invalidateAssignee(actor.organizationId, task.assigneeId);
    eventsBroker.publishTaskStatusUpdated(actor.organizationId, task.id, task.status);
    return task;
  }

  async list(actor: AuthUser, query: ListTasksQuery) {
    const assigneeId = query.assigneeId;
    const where = {
      organizationId: actor.organizationId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(assigneeId ? { assigneeId } : {}),
    };

    if (assigneeId) {
      const version = await this.cacheService.getVersion(actor.organizationId, assigneeId);
      const cacheKey = this.cacheService.buildListKey(
        {
          organizationId: actor.organizationId,
          assigneeId,
          page: query.page,
          limit: query.limit,
          status: query.status,
          priority: query.priority,
        },
        version,
      );

      const cached = await this.cacheService.get<{ items: unknown[]; meta: unknown }>(cacheKey);
      if (cached) {
        return { ...cached, cached: true };
      }

      const result = await this.fetchTaskList(where, query.page, query.limit);
      await this.cacheService.set(cacheKey, result);
      return { ...result, cached: false };
    }

    const result = await this.fetchTaskList(where, query.page, query.limit);
    return { ...result, cached: false };
  }

  async getById(id: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, organizationId },
      select: taskDetailResponseSelect,
    });

    if (!task) {
      throw new AppError(404, 'NOT_FOUND', 'Task not found');
    }

    return task;
  }

  async update(actor: AuthUser, id: string, input: UpdateTaskInput) {
    const existing = await this.prisma.task.findFirst({ where: { id, organizationId: actor.organizationId } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    if (input.projectId) {
      await this.ensureProjectInOrganization(input.projectId, actor.organizationId);
    }

    if (Object.prototype.hasOwnProperty.call(input, 'assigneeId')) {
      await this.ensureAssigneeInOrganization(actor.organizationId, input.assigneeId ?? undefined);
    }

    await this.prisma.task.update({
      where: { id },
      data: {
        ...(input.projectId ? { projectId: input.projectId } : {}),
        ...(input.title ? { title: input.title } : {}),
        ...(Object.prototype.hasOwnProperty.call(input, 'description') ? { description: input.description } : {}),
        ...(input.priority ? { priority: input.priority } : {}),
        ...(Object.prototype.hasOwnProperty.call(input, 'assigneeId') ? { assigneeId: input.assigneeId } : {}),
        ...(Object.prototype.hasOwnProperty.call(input, 'dueDate') ? { dueDate: input.dueDate } : {}),
        updatedById: actor.userId,
      },
    });

    const updated = await this.prisma.task.findFirst({
      where: { id, organizationId: actor.organizationId },
      select: taskResponseSelect,
    });

    if (!updated) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    await Promise.all([
      this.cacheService.invalidateAssignee(actor.organizationId, existing.assigneeId),
      this.cacheService.invalidateAssignee(actor.organizationId, updated.assigneeId),
    ]);

    return updated;
  }

  async updateStatus(actor: AuthUser, id: string, status: TaskStatus) {
    const existing = await this.prisma.task.findFirst({ where: { id, organizationId: actor.organizationId } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    if (!canTransitionTaskStatus(existing.status, status, existing.lastActiveStatus)) {
      throw new AppError(400, 'INVALID_STATUS_TRANSITION', `Cannot transition task from ${existing.status} to ${status}`);
    }

    const nextCompletedAt = status === TaskStatus.DONE ? new Date() : existing.completedAt;
    const nextLastActiveStatus = status === TaskStatus.BLOCKED
      ? existing.status
      : existing.status === TaskStatus.BLOCKED && isActiveTaskStatus(status)
        ? null
        : existing.lastActiveStatus;

    const task = await this.prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id },
        data: {
          status,
          completedAt: nextCompletedAt,
          lastActiveStatus: nextLastActiveStatus,
          updatedById: actor.userId,
        },
      });

      const updated = await tx.task.findFirst({
        where: { id, organizationId: actor.organizationId },
        select: taskResponseSelect,
      });

      if (!updated) {
        throw new AppError(404, 'NOT_FOUND', 'Task not found');
      }

      await tx.taskStatusHistory.create({
        data: {
          taskId: id,
          fromStatus: existing.status,
          toStatus: status,
          changedById: actor.userId,
        },
      });

      return updated;
    });

    await this.cacheService.invalidateAssignee(actor.organizationId, task.assigneeId);
    eventsBroker.publishTaskStatusUpdated(actor.organizationId, task.id, task.status);
    return task;
  }

  async delete(actor: AuthUser, id: string) {
    const existing = await this.prisma.task.findFirst({ where: { id, organizationId: actor.organizationId } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Task not found');

    await this.prisma.task.delete({ where: { id } });
    await this.cacheService.invalidateAssignee(actor.organizationId, existing.assigneeId);
    return { message: 'Task deleted successfully' };
  }

  private async fetchTaskList(where: Record<string, unknown>, page: number, limit: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.task.findMany({
        where,
        select: taskResponseSelect,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.task.count({ where }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  private async ensureProjectInOrganization(projectId: string, organizationId: string) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId, organizationId } });
    if (!project) throw new AppError(400, 'VALIDATION_ERROR', 'projectId must belong to your organization');
  }

  private async ensureAssigneeInOrganization(organizationId: string, assigneeId?: string) {
    if (!assigneeId) return;
    const user = await this.prisma.user.findFirst({ where: { id: assigneeId, organizationId, isActive: true } });
    if (!user) throw new AppError(400, 'VALIDATION_ERROR', 'assigneeId must reference an active user in your organization');
  }
}
