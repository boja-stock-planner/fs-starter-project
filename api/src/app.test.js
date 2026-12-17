import { describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from './shared/errorHandler.js';
import { HttpError } from './shared/httpError.js';
import { requestId } from './shared/requestId.js';
import { createApp } from './app.js';
import { apiModules } from './modules/index.js';
import { createLogger } from './shared/logger.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const config = { demoMode: false, mlMode: 'mock', nodeEnv: 'test', adminUsername: 'admin', jwtSecret: 'x'.repeat(32), sessionVersion: 1 };

describe('HTTP application', () => {
  it('reports health with a request id', async () => {
    const response = await request(createApp({ config })).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', demoMode: false, mlMode: 'mock' } });
    expect(response.headers['x-request-id']).toBeTruthy();
  });


  it('logs server errors with the request id but not cookies', async () => {
    const entries = [];
    const logger = createLogger({ writeInfo: () => {}, writeError: (entry) => entries.push(JSON.parse(entry)), isSilent: false, now: () => new Date() });
    const app = express();
    app.use(requestId);
    app.use((req, res, next) => { req.logger = logger; next(); });
    app.get('/', () => { throw new Error('boom'); });
    app.use(errorHandler);
    const response = await request(app).get('/').set('Cookie', 'sid=secret');
    expect(entries[0]).toMatchObject({ level: 'error', event: 'request_failed', requestId: response.headers['x-request-id'] });
    expect(entries[0].stack).toContain('boom');
    expect(JSON.stringify(entries[0])).not.toContain('sid=secret');
  });

  it('logs a handled internal server error', async () => {
    const entries = [];
    const logger = createLogger({ writeInfo: () => {}, writeError: (entry) => entries.push(JSON.parse(entry)), isSilent: false, now: () => new Date() });
    const app = express();
    app.use(requestId);
    app.use((req, res, next) => { req.logger = logger; next(); });
    app.get('/', () => { throw new HttpError(500, 'INTERNAL', 'Internal failure'); });
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(entries[0]).toMatchObject({ level: 'error', requestId: response.headers['x-request-id'] });
  });

  it('protects a registered module without individual auth middleware', async () => {
    const secureConfig = { ...config, adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7 };
    const createRoutes = () => { const router = express.Router(); router.get('/', (req, res) => res.sendStatus(200)); return router; };
    apiModules.push({ path: '/uji', createRoutes });
    try {
      const app = createApp({ config: secureConfig });
      expect((await request(app).get('/api/v1/uji')).status).toBe(401);
      const login = await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' });
      expect((await request(app).get('/api/v1/uji').set('Cookie', login.headers['set-cookie'][0])).status).toBe(200);
    } finally { apiModules.pop(); }
  });

  it('serves API documentation without a session', async () => {
    const app = createApp({ config });
    const page = await request(app).get('/api/docs');
    expect(page.status).toBe(200);
    expect(page.headers['content-type']).toMatch(/html/);
    const specification = await request(app).get('/api/docs/openapi.json');
    expect(specification.status).toBe(200);
    expect(Object.keys(specification.body.paths)).toEqual(
      expect.arrayContaining(['/api/v1/health', '/api/v1/auth/masuk', '/api/v1/pengaturan']),
    );
  });

  it('returns the standard not found error', async () => {
    const token = jwt.sign({ sub: 'admin', ver: 1 }, config.jwtSecret);
    const response = await request(createApp({ config })).get('/api/v1/tidak-ada').set('Cookie', `sid=${token}`);
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Alamat tidak ditemukan.' },
    });
  });

  it('hides internal error details and includes the request id', async () => {
    const app = express();
    app.use(requestId);
    app.get('/', () => {
      throw new Error('boom');
    });
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: 'INTERNAL',
        message: 'Ada kesalahan di server. Data tidak berubah.',
        detail: { requestId: response.headers['x-request-id'] },
      },
    });
    expect(JSON.stringify(response.body)).not.toContain('boom');
  });

  it('rejects malformed JSON as a client error', async () => {
    const response = await request(createApp({ config }))
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects JSON bodies larger than the limit', async () => {
    const response = await request(createApp({ config }))
      .post('/api/v1/health')
      .send({ text: 'x'.repeat(110000) });
    expect(response.status).toBe(413);
  });
  it('limits excessive API requests per IP', async () => {
    const app = createApp({ config });
    for (let count = 0; count < 300; count++) {
      expect((await request(app).get('/api/v1/health')).status).toBe(200);
    }
    const response = await request(app).get('/api/v1/health');
    expect(response.status).toBe(429);
    expect(response.body.error).toMatchObject({ code: 'RATE_LIMITED', message: 'Terlalu cepat, tunggu sebentar.' });
    expect(response.headers['retry-after']).toBeTruthy();
  });

});
