import 'dotenv/config';
import Joi from 'joi';

const DEFAULT_PORT = 3000;
const JWT_SECRET_MIN_LENGTH = 32;
const DEFAULT_SESSION_TTL_DAYS = 7;

const schema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().empty('').default(DEFAULT_PORT),
  DATABASE_URL: Joi.string().required(),
  ADMIN_USERNAME: Joi.string().required(),
  ADMIN_PASSWORD_HASH: Joi.string().required(),
  JWT_SECRET: Joi.string().min(JWT_SECRET_MIN_LENGTH).required(),
  SESSION_VERSION: Joi.number().integer().min(1).default(1),
  SESSION_TTL_DAYS: Joi.number().integer().min(1).default(DEFAULT_SESSION_TTL_DAYS),
  DEMO_MODE: Joi.boolean().truthy('true').falsy('false').default(false),
}).unknown();

export function loadConfig(env = process.env) {
  const { value: settings, error } = schema.validate(env, { abortEarly: false });
  if (error) throw new Error(error.details.map((issue) => issue.path.join('.')).join(', '));
  return Object.freeze({
    nodeEnv: settings.NODE_ENV,
    isProduction: settings.NODE_ENV === 'production',
    port: settings.PORT,
    databaseUrl: settings.DATABASE_URL,
    adminUsername: settings.ADMIN_USERNAME,
    adminPasswordHash: settings.ADMIN_PASSWORD_HASH,
    jwtSecret: settings.JWT_SECRET,
    sessionVersion: settings.SESSION_VERSION,
    sessionTtlDays: settings.SESSION_TTL_DAYS,
    demoMode: settings.DEMO_MODE,
  });
}

export function loadTestDatabaseUrl() {
  const databaseUrl =
    process.env.TEST_DATABASE_URL || 'postgres://boja:boja@localhost:5433/boja_test';
  if (new URL(databaseUrl).pathname !== '/boja_test')
    throw new Error('TEST_DATABASE_URL must point to boja_test');
  return databaseUrl;
}
