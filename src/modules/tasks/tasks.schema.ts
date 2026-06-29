import { Priority, TaskStatus } from '@prisma/client';
import { z } from 'zod';

const futureDateSchema = z
  .iso.datetime({ message: 'dueDate must be a valid ISO datetime string' })
  .transform((value) => new Date(value))
  .refine((value) => value.getTime() > Date.now(), 'dueDate must be a future date');

export const taskIdParamsSchema = z.object({ id: z.string().min(1, 'id is required') });

export const createTaskSchema = z.object({
  projectId: z.string().min(1, 'projectId is required'),
  title: z.string().trim().min(1, 'title is required'),
  description: z.string().trim().max(2000).optional(),
  priority: z.nativeEnum(Priority).default(Priority.MEDIUM),
  assigneeId: z.string().min(1).optional(),
  dueDate: futureDateSchema.optional(),
});

export const updateTaskSchema = z
  .object({
    projectId: z.string().min(1).optional(),
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    priority: z.nativeEnum(Priority).optional(),
    assigneeId: z.string().min(1).nullable().optional(),
    dueDate: futureDateSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'At least one field must be provided');

export const updateTaskStatusSchema = z.object({
  status: z.nativeEnum(TaskStatus),
});

export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(Priority).optional(),
  assigneeId: z.string().min(1).optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
