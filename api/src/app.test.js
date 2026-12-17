import { describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from './shared/errorHandler.js';
import { requestId } from './shared/requestId.js';
import { createApp } from './app.js';

const config = { demoMode: false };

describe('HTTP application', () => {
  it('reports health with a request id', async () => {
    const response = await request(createApp({ config })).get('/api/v1/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', demoMode: false } });
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('returns the standard not found error', async () => {
    const response = await request(createApp({ config })).get('/api/v1/tidak-ada');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Alamat tidak ditemukan.' } });
  });

  it('hides internal error details and includes the request id', async () => {
    const app = express();
    app.use(requestId);
    app.get('/', () => { throw new Error('boom'); });
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { code: 'INTERNAL', message: 'Ada kesalahan di server. Data tidak berubah.', detail: { requestId: response.headers['x-request-id'] } } });
    expect(JSON.stringify(response.body)).not.toContain('boom');
  });

  it('rejects JSON bodies larger than the limit', async () => {
    const response = await request(createApp({ config })).post('/api/v1/health').send({ text: 'x'.repeat(110000) });
    expect(response.status).toBe(413);
  });
});
