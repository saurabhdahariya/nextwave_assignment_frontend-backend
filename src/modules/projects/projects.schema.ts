import { z } from 'zod';

export const projectIdParamsSchema = z.object({ id: z.string().min(1, 'id is required') });

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'name is required'),
  description: z.string().trim().max(1000).optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'At least one field must be provided');

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
