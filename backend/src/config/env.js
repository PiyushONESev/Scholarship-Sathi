import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '..', '.env');

dotenv.config({ path: envPath });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional().default(''),
  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),
  SUPABASE_STORAGE_BUCKET: z.string().default('scholarship-documents'),
  JWT_SECRET: z.string().min(16).optional().default('dev-only-insecure-secret-change-me'),
  JWT_EXPIRES_IN: z.string().default('24h'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash'),
  TAVILY_API_KEY: z.string().optional().default(''),
  RESEARCH_RUN_TIMEOUT_MS: z.coerce.number().int().min(5000).default(120000),
  STALE_RUN_THRESHOLD_MS: z.coerce.number().int().min(10000).default(180000)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production') {
  if (!parsed.data.DATABASE_URL) {
    console.error('DATABASE_URL is required in production.');
    process.exit(1);
  }
  if (!parsed.data.SUPABASE_URL || !parsed.data.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production.');
    process.exit(1);
  }
  if (parsed.data.JWT_SECRET === 'dev-only-insecure-secret-change-me') {
    console.error('A strong JWT_SECRET is required in production.');
    process.exit(1);
  }
}

export const env = parsed.data;
