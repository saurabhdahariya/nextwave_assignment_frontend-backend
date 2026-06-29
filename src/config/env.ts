import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url().default('postgresql://postgres:postgres@localhost:5432/task_tracker?schema=public'),
  JWT_ACCESS_SECRET: z.string().min(32).default('local-access-secret-for-dev-only-1234567890'),
  JWT_REFRESH_SECRET: z.string().min(32).default('local-refresh-secret-for-dev-only-123456789'),
  JWT_ISSUER: z.string().min(2).default('team-task-tracker-api'),
  JWT_AUDIENCE: z.string().min(2).default('team-task-tracker-clients'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().max(1440).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().max(30).default(7),
  REDIS_URL: z.url().default('redis://localhost:6379'),
  REDIS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().max(3600).default(90),
  SWAGGER_BASE_URL: z.url().default('http://localhost:3000'),
  CORS_ORIGIN: z.string().default(''),
  REQUEST_BODY_LIMIT: z.string().regex(/^[1-9][0-9]*(kb|mb)$/i, 'REQUEST_BODY_LIMIT must look like 100kb or 1mb').default('100kb'),
}).superRefine((value, ctx) => {
  if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
    ctx.addIssue({
      code: 'custom',
      path: ['JWT_REFRESH_SECRET'],
      message: 'JWT access and refresh secrets must be different',
    });
  }

  if (value.NODE_ENV === 'production' && value.CORS_ORIGIN.trim().length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['CORS_ORIGIN'],
      message: 'CORS_ORIGIN must be configured in production',
    });
  }
});

export const env = envSchema.parse(process.env);
