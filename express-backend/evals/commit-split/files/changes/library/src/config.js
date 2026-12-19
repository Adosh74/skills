import { z } from 'zod';

const NodeEnvEnum = z.enum(['development', 'staging', 'production', 'test']);

const envSchema = z.object({
  NODE_ENV: NodeEnvEnum.default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  BODY_LIMIT: z.string().default('1mb'),
  SEED_SAMPLE_BOOKS: z.enum(['true', 'false']).default('true'),
});

// eslint-disable-next-line node/no-process-env
const env = envSchema.safeParse(process.env);

if (!env.success) {
  console.error('Invalid environment variables:', env.error.format());
  throw new Error('Invalid environment variables');
}

const serverEnv = {
  nodeEnv: env.data.NODE_ENV,
  port: env.data.PORT,
  mongoUri: env.data.MONGO_URI,
  bodyLimit: env.data.BODY_LIMIT,
  seedSampleBooks: env.data.SEED_SAMPLE_BOOKS === 'true',
};

export { serverEnv };
