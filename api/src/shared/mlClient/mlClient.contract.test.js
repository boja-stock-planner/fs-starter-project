import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { loadMlContractConfig } from '../../config.js';
import { createMockMlClient } from './mockMlClient.js';
import { createHttpMlClient } from './httpMlClient.js';

let server;
let baseUrl;
const key = 'k'.repeat(32);
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.get('/health', (req, res) => res.json({ ['ok']: true, modelForecast: 'holt', modelIntent: 'tfidf-logreg-v2' }));
  app.post('/forecast', (req, res) => res.json({ model: 'holt', data_sampai: '2026-12-12', metrik: { mae: 640, wape: 0.21, pembanding: [] }, hasil: [{ produk_id: 'AL', perkiraan: 3500, bawah: 2800, atas: 4300, status: 'ok' }] }));
  app.post('/classify', (req, res) => res.json({ intent: 'data_produksi', skor: 0.91, model: 'tfidf-logreg-v2' }));
  app.post('/ask', (req, res) => res.json({ intent: 'data_produksi', skor: 0.93, jawaban: 'Contoh', sumber: ['pengaturan'], status: 'ok', model: 'gemini' }));
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());

const providers = [
  ['mock', () => createMockMlClient()],
  ['http', () => createHttpMlClient({ mlBaseUrl: baseUrl, mlInternalKey: key, mlTimeoutMs: 20000 })],
];
const contractConfig = loadMlContractConfig();
if (contractConfig.mlBaseUrl) providers.push(['FastAPI', () => createHttpMlClient({ ...contractConfig, mlTimeoutMs: 20000 })]);

describe.each(providers)('%s contract', (provider, createClient) => {
  it('returns domain shapes for health, forecast, classification and answer', async () => {
    const client = createClient();
    expect((await client.checkHealth()).isReady).toBe(true);
    const forecast = await client.requestForecast({ orders: [{ tanggal: '2026-12-12', produkId: 'AL', qty: 10 }], horizonHari: 30 });
    expect(forecast.hasil[0]).toEqual(expect.objectContaining({ produkId: expect.any(String), perkiraan: expect.any(Number), bawah: expect.any(Number), atas: expect.any(Number), status: 'ok' }));
    expect(['data_bisnis', 'data_perkiraan', 'data_resep', 'cara_sop', 'data_produksi', 'luar']).toContain((await client.classifyQuestion('brp kg jahe buat produksi ini?')).intent);
    expect(['ok', 'template', 'ditolak']).toContain((await client.askQuestion({ pertanyaan: 'brp kg jahe buat produksi ini?', halaman: 'beranda', intent: 'data_produksi', konteks: {} })).status);
  });
});
