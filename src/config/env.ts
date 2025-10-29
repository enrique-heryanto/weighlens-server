import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(8000),

  JWT_SECRET: z.string().min(1),
  JWT_EXPIRES_IN: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  GOOGLE_API_CALLBACK_URL: z.string(),

  APP_URL: z.string(),
  FRONTEND_URL: z.string(),

  EMAIL_HOST: z.string().min(1),
  EMAIL_FROM: z.string(),
  EMAIL_PORT: z.coerce.number().default(587),
  EMAIL_USER: z.string().min(1),
  EMAIL_PASS: z.string().min(1),

  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional().default(''),
});

// Validate process.env against the schema
export const env = envSchema.parse(process.env);
