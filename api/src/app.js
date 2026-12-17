import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { apiDocs } from './shared/apiDocs.js';
import { requireAuth } from './shared/requireAuth.js';
import { pengaturanRoutes } from './modules/pengaturan/pengaturan.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { requestId } from './shared/requestId.js';
import { HttpError, notFound } from './shared/httpError.js';
import { errorHandler } from './shared/errorHandler.js';

const JSON_BODY_LIMIT = '100kb';
const API_MAX_REQUESTS = 300;
const API_WINDOW_MS = 300000;

export function createApp({ config, db, mlClient }) {
  const app = express();
  app.locals.mlClient = mlClient;
  app.use(helmet());
  app.set('trust proxy', 1);
  app.use(requestId);
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  app.use('/api/docs', apiDocs());
  app.use('/api/v1', rateLimit({
    windowMs: API_WINDOW_MS,
    limit: API_MAX_REQUESTS,
    handler: (req, res, next) => next(new HttpError(429, 'RATE_LIMITED', 'Terlalu cepat, tunggu sebentar.')),
  }));
  app.use('/api/v1/health', healthRoutes(config));
  app.use('/api/v1/auth', authRoutes(config));
  app.use('/api/v1/pengaturan', requireAuth(config), pengaturanRoutes(db));
  app.use((req, res, next) => next(notFound('Alamat tidak ditemukan.')));
  app.use(errorHandler);
  return app;
}
