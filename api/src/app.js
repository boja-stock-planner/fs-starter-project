import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { apiDocs } from './shared/apiDocs.js';
import { requireAuth } from './shared/requireAuth.js';
import { blockBotWrites, requireInternalKey } from './shared/requireInternalKey.js';
import { apiModules } from './modules/index.js';
import { createAppLogger } from './shared/logger.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { requestId } from './shared/requestId.js';
import { HttpError, notFound } from './shared/httpError.js';
import { errorHandler } from './shared/errorHandler.js';
import { createOngkirClient } from './modules/ongkir/ongkirClient.js';

const JSON_BODY_LIMIT = '100kb';
const API_MAX_REQUESTS = 300;
const API_WINDOW_MS = 300000;

function logRequest(logger) {
  return (req, res, next) => {
    const mulai = Date.now();
    req.logger = logger;
    res.on('finish', () => logger.logInfo('request', { requestId: req.requestId, method: req.method, path: req.path, status: res.statusCode, durasiMs: Date.now() - mulai }));
    next();
  };
}

function registerPublicRoutes(app, config) {
  app.use('/api/docs', apiDocs());
  app.use('/api/v1', rateLimit({
    windowMs: API_WINDOW_MS,
    limit: API_MAX_REQUESTS,
    handler: (req, res, next) => next(new HttpError(429, 'RATE_LIMITED', 'Terlalu cepat, tunggu sebentar.')),
  }));
  app.use('/api/v1/health', healthRoutes(config));
  app.use('/api/v1/auth', authRoutes(config));
}

function registerProtectedAuthentication(app, config) {
  app.post('/api/v1/ai/tanya', requireInternalKey(config));
  app.get('/api/v1/saran-produksi', requireInternalKey(config));
  app.get('/api/v1/bot/ringkas', requireInternalKey(config));
  app.post('/api/v1/bot/tanya', requireInternalKey(config));
  app.use('/api/v1', blockBotWrites(config));
  const sessionAuth = requireAuth(config);
  app.use('/api/v1', (req, res, next) => req.user ? next() : sessionAuth(req, res, next));
}

export function createApp({ config, db, mlClient, logger = createAppLogger(config.nodeEnv) }) {
  const app = express();
  app.locals.mlClient = mlClient;
  app.locals.ongkirClient = createOngkirClient(config);
  app.use(helmet());
  app.set('trust proxy', 1);
  app.use(requestId);
  app.use(logRequest(logger));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  registerPublicRoutes(app, config);
  registerProtectedAuthentication(app, config);
  for (const modul of apiModules) app.use(`/api/v1${modul.path}`, modul.createRoutes(db));
  app.use((req, res, next) => next(notFound('Alamat tidak ditemukan.')));
  app.use(errorHandler);
  return app;
}
