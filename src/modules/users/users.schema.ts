import { Role } from '@prisma/client';
import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'password must be at least 8 characters long')
  .regex(/[A-Z]/, 'password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'password must contain at least one number');

export const userIdParamsSchema = z.object({ id: z.string().min(1, 'id is required') });

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'name is required'),
  email: z.email('email must be valid').transform((value) => value.toLowerCase()),
  password: passwordSchema,
  role: z.nativeEnum(Role),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).optional(),
    email: z.email('email must be valid').transform((value) => value.toLowerCase()).optional(),
    role: z.nativeEnum(Role).optional(),
    isActive: z.boolean().optional(),
    password: passwordSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'At least one field must be provided');

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
