import { describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from './shared/errorHandler.js';
import { requestId } from './shared/requestId.js';
import { createApp } from './app.js';

const config = { demoMode: false, mlMode: 'mock' };

describe('HTTP application', () => {
  it('reports health with a request id', async () => {
    const response = await request(createApp({ config })).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', demoMode: false, mlMode: 'mock' } });
    expect(response.headers['x-request-id']).toBeTruthy();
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
    const response = await request(createApp({ config })).get('/api/v1/tidak-ada');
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
