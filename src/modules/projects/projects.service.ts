import { PrismaClient } from '@prisma/client';
import { AppError } from '../../common/errors/app-error';
import { TaskCacheService } from '../tasks/task-cache.service';
import { CreateProjectInput, UpdateProjectInput } from './projects.schema';

export class ProjectsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly taskCacheService = new TaskCacheService(),
  ) {}

  list(organizationId: string) {
    return this.prisma.project.findMany({ where: { organizationId }, orderBy: { createdAt: 'desc' } });
  }

  async getById(id: string, organizationId: string) {
    const project = await this.prisma.project.findFirst({ where: { id, organizationId } });
    if (!project) throw new AppError(404, 'NOT_FOUND', 'Project not found');
    return project;
  }

  create(organizationId: string, createdById: string, input: CreateProjectInput) {
    return this.prisma.project.create({
      data: { organizationId, createdById, name: input.name, description: input.description },
    });
  }

  async update(id: string, organizationId: string, input: UpdateProjectInput) {
    await this.getById(id, organizationId);
    const impactedAssigneeIds = await this.findProjectAssigneeIds(id, organizationId);

    await this.prisma.project.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(Object.prototype.hasOwnProperty.call(input, 'description') ? { description: input.description } : {}),
      },
    });

    await this.taskCacheService.invalidateAssignees(organizationId, impactedAssigneeIds);

    return this.getById(id, organizationId);
  }

  async delete(id: string, organizationId: string) {
    const project = await this.getById(id, organizationId);
    const taskCount = await this.prisma.task.count({ where: { projectId: id, organizationId } });
    if (taskCount > 0) {
      throw new AppError(409, 'CONFLICT', 'Cannot delete a project that still has tasks');
    }

    await this.prisma.project.delete({ where: { id: project.id } });
    return { message: 'Project deleted successfully' };
  }

  private async findProjectAssigneeIds(projectId: string, organizationId: string): Promise<string[]> {
    const tasks = await this.prisma.task.findMany({
      where: { projectId, organizationId, assigneeId: { not: null } },
      select: { assigneeId: true },
    });

    return tasks.map((task) => task.assigneeId).filter((assigneeId): assigneeId is string => Boolean(assigneeId));
  }
}
