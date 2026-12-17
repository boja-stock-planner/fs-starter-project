import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { authRoutes } from './modules/auth/auth.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { requestId } from './shared/requestId.js';
import { notFound } from './shared/httpError.js';
import { errorHandler } from './shared/errorHandler.js';

const JSON_BODY_LIMIT = '100kb';

export function createApp({ config }) {
  const app = express();
  app.use(helmet());
  app.set('trust proxy', 1);
  app.use(requestId);
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  app.use('/api/v1/health', healthRoutes(config));
  app.use('/api/v1/auth', authRoutes(config));
  app.use((req, res, next) => next(notFound('Alamat tidak ditemukan.')));
  app.use(errorHandler);
  return app;
}
