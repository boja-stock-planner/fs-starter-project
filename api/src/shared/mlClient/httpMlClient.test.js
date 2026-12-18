import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { createHttpMlClient } from './httpMlClient.js';

let server;
let baseUrl;
let lastRequest;
let responseStatus = 200;
let delayMs = 0;
const KEY = 'k'.repeat(32);

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use(async (req, res) => {
    lastRequest = { headers: req.headers, body: req.body };
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (responseStatus === 503) return res.status(responseStatus).send('Server unavailable');
    if (responseStatus !== 200) return res.status(responseStatus).json({ error: { code: responseStatus === 429 ? 'AI_QUOTA' : 'AI_TIMEOUT' } });
    return res.json({ model: 'holt', data_sampai: '2026-12-12', metrik: { mae: 1, wape: 0.2, pembanding: [] }, hasil: [{ produk_id: 'AL', perkiraan: 10, bawah: 8, atas: 12, status: 'ok' }] });
  });
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());

function client(url = baseUrl, timeoutMs = 5000) {
  return createHttpMlClient({ mlBaseUrl: url, mlInternalKey: KEY, mlTimeoutMs: timeoutMs });
}

describe('HTTP ML client', () => {
  it('sends the key and maps forecast fields at the boundary', async () => {
    const forecast = await client().requestForecast({ orders: [{ tanggal: '2026-12-12', produkId: 'AL', qty: 10 }], horizonHari: 30 });
    expect(lastRequest.headers['x-internal-key']).toBe(KEY);
    expect(lastRequest.body).toMatchObject({ orders: [{ produk_id: 'AL' }], horizon_hari: 30 });
    expect(forecast.hasil[0].produkId).toBe('AL');
  });
  it('maps quota and invalid contracts', async () => {
    responseStatus = 429;
    await expect(client().askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 429, code: 'AI_QUOTA' });
    responseStatus = 422;
    await expect(client().requestForecast({ orders: [], horizonHari: 30 })).rejects.toMatchObject({ status: 500, code: 'INTERNAL' });
    responseStatus = 503;
    await expect(client().checkHealth()).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
    responseStatus = 200;
  });
  it('maps unavailable service and timeouts', async () => {
    await expect(client('http://127.0.0.1:1').checkHealth()).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
    delayMs = 200;
    await expect(client(baseUrl, 100).requestForecast({ orders: [], horizonHari: 30 })).rejects.toMatchObject({ status: 504, code: 'ML_TIMEOUT' });
    await expect(client(baseUrl, 100).askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 504, code: 'AI_TIMEOUT' });
    delayMs = 0;
  });
});
