import 'dotenv/config';
import Joi from 'joi';

const DEFAULT_PORT = 3000;
const DEFAULT_ML_TIMEOUT_MS = 20000;
const ML_INTERNAL_KEY_MIN_LENGTH = 32;
const JWT_SECRET_MIN_LENGTH = 32;
const BOT_INTERNAL_KEY_MIN_LENGTH = 32;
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
  ML_MOCK_SKENARIO: Joi.string().valid('normal', 'lambat', 'kuota-habis', 'ai-gagal', 'mati', 'ambigu', 'resep').default('normal'),
  ML_MODE: Joi.string().valid('mock', 'http').default('mock'),
  ML_BASE_URL: Joi.when('ML_MODE', { ['is']: 'http', then: Joi.string().uri({ scheme: ['http', 'https'] }).required(), otherwise: Joi.string().empty('') }),
  ML_INTERNAL_KEY: Joi.when('ML_MODE', { ['is']: 'http', then: Joi.string().min(ML_INTERNAL_KEY_MIN_LENGTH).required(), otherwise: Joi.string().empty('') }),
  ML_TIMEOUT_MS: Joi.number().integer().min(1).default(DEFAULT_ML_TIMEOUT_MS),
  BOT_INTERNAL_KEY: Joi.string().min(BOT_INTERNAL_KEY_MIN_LENGTH).allow('').default(''),
  ONGKIR_MODE: Joi.string().valid('mock', 'http').default('http'),
  ONGKIR_MOCK_SKENARIO: Joi.string().valid('normal', 'kunci-salah', 'kuota-habis', 'resi-salah').default('normal'),
  ONGKIR_API_KEY: Joi.string().allow('').default(''),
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
    mlMode: settings.ML_MODE,
    mlMockSkenario: settings.ML_MOCK_SKENARIO,
    mlBaseUrl: settings.ML_BASE_URL,
    mlInternalKey: settings.ML_INTERNAL_KEY,
    mlTimeoutMs: settings.ML_TIMEOUT_MS,
    botInternalKey: settings.BOT_INTERNAL_KEY,
    ongkirMode: settings.ONGKIR_MODE,
    ongkirMockSkenario: settings.ONGKIR_MOCK_SKENARIO,
    ongkirApiKey: settings.ONGKIR_API_KEY,
  });
}

export function loadTestDatabaseUrl() {
  const databaseUrl =
    process.env.TEST_DATABASE_URL || 'postgres://boja:boja@localhost:5433/boja_test';
  if (new URL(databaseUrl).pathname !== '/boja_test')
    throw new Error('TEST_DATABASE_URL must point to boja_test');
  return databaseUrl;
}

export function loadMlContractConfig() {
  return { mlBaseUrl: process.env.ML_CONTRACT_URL, mlInternalKey: process.env.ML_CONTRACT_KEY };
}
