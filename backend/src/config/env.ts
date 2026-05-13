import { z } from 'zod';
import dotenv from 'dotenv';
dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3001'),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  QDRANT_URL: z.string(),
  QDRANT_COLLECTION_PREFIX: z
    .string()
    .default('user_docs_gemini_embedding_001'),
  QDRANT_VECTOR_SIZE: z
    .string()
    .transform((v) => parseInt(v, 10))
    .default(3072),
  GEMINI_API_KEY: z.string(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash-lite'),
  GEMINI_EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
  GEMINI_MAX_OUTPUT_TOKENS: z.string().transform(Number).default(8192),
  GEMINI_TEMPERATURE: z.string().transform(Number).default(0.3),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  JWT_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE_MB: z.string().transform(Number).default(20),
  MAX_FILES_PER_UPLOAD: z.string().transform(Number).default(5),
  CHUNK_SIZE: z
    .string()
    .transform((v) => parseInt(v, 10))
    .default(512),
  CHUNK_OVERLAP: z
    .string()
    .transform((v) => parseInt(v, 10))
    .default(64),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
export default env;
