import { PrismaClient } from '@prisma/client';
import { AppError } from '../../common/errors/app-error';
import { hashPassword } from '../../common/utils/password';
import { TaskCacheService } from '../tasks/task-cache.service';
import { CreateUserInput, UpdateUserInput } from './users.schema';

const userSelect = {
  id: true,
  organizationId: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class UsersService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly taskCacheService = new TaskCacheService(),
  ) {}

  list(organizationId: string) {
    return this.prisma.user.findMany({ where: { organizationId }, select: userSelect, orderBy: { createdAt: 'desc' } });
  }

  async getById(id: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({ where: { id, organizationId }, select: userSelect });
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
    return user;
  }

  async create(organizationId: string, input: CreateUserInput) {
    const passwordHash = await hashPassword(input.password);
    return this.prisma.user.create({
      data: { organizationId, name: input.name, email: input.email, passwordHash, role: input.role },
      select: userSelect,
    });
  }

  async update(id: string, organizationId: string, input: UpdateUserInput) {
    await this.getById(id, organizationId);
    await this.prisma.user.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.email ? { email: input.email } : {}),
        ...(input.role ? { role: input.role } : {}),
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
        ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
      },
    });

    await this.taskCacheService.invalidateAssignee(organizationId, id);

    return this.getById(id, organizationId);
  }

  async deactivate(id: string, organizationId: string) {
    await this.getById(id, organizationId);
    await this.prisma.user.update({ where: { id }, data: { isActive: false } });
    await this.taskCacheService.invalidateAssignee(organizationId, id);
    return this.getById(id, organizationId);
  }
}
