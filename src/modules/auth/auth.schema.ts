import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'password must be at least 8 characters long')
  .regex(/[A-Z]/, 'password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'password must contain at least one number');

const organizationSlugSchema = z
  .string()
  .trim()
  .min(2, 'organizationSlug is required')
  .max(50, 'organizationSlug must be 50 characters or fewer')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'organizationSlug must contain only lowercase letters, numbers, and hyphens')
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  organizationName: z.string().trim().min(2, 'organizationName is required'),
  organizationSlug: organizationSlugSchema,
  name: z.string().trim().min(2, 'name is required'),
  email: z.email('email must be valid').transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  organizationSlug: organizationSlugSchema,
  email: z.email('email must be valid').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'password is required'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
