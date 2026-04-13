/**
 * Zod-validated environment variables — single source of truth for process.env.
 *
 * Rules (enforced by AIDeveloperOS gate RAW_ENV_ACCESS):
 * - NEVER read process.env.X outside this file or lib/config/*
 * - Add new vars here with a schema entry, then import { env } elsewhere.
 * - Fail-fast on startup if any required var is missing or malformed.
 *
 * See .devos/runtime-validation.md for rationale.
 */
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  // Server-side base URL (SSR). Optional; api-client derives a default.
  NEXT_PUBLIC_API_URL: z.string().url().optional(),

  // Local dev server port. Next.js respects PORT for `next dev`.
  PORT: z.coerce.number().int().positive().default(3000),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error(
    '  Environment validation failed:\n',
    parsed.error.flatten().fieldErrors
  );
  throw new Error('Invalid environment — see errors above');
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
