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
  app.post('/classify', (req, res) => res.json({ intent: 'data_produksi', skor: 0.91, model: 'tfidf-logreg-v2', aksi: 'jawab', pilihan: [] }));
  app.post('/extract', (req, res) => res.json({ produk_id: 'AL', pemesan_id: null, area: null, periode: [{ dari: '2026-12-01', sampai: '2026-12-20', label: 'bulan ini' }], jumlah: [], ambigu: [] }));
  app.post('/ask', (req, res) => res.json({ intent: 'data_produksi', skor: 0.93, jawaban: 'Contoh', sumber: ['pengaturan'], status: 'ok', model: 'glm', template_guard: false }));
  app.post('/explain', (req, res) => res.json({ penjelasan: 'Naik karena tren.', faktor: ['Tren naik: +12%'], sumber: ['perkiraan'], status: 'ok', model: 'glm', template_guard: false }));
  app.post('/insight', (req, res) => res.json({ ringkasan: 'Stabil.', temuan: [], sumber: ['pesanan'], status: 'ok', model: 'glm', template_guard: false }));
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
  it('returns domain shapes for health, forecast, classify, extract, ask, explain, and insight', async () => {
    const client = createClient();
    expect((await client.checkHealth()).isReady).toBe(true);
    const forecast = await client.requestForecast({ orders: [{ tanggal: '2026-12-12', produkId: 'AL', qty: 10 }], horizonHari: 30 });
    expect(forecast.hasil[0]).toEqual(expect.objectContaining({ produkId: expect.any(String), perkiraan: expect.any(Number), bawah: expect.any(Number), atas: expect.any(Number), status: 'ok' }));
    expect(['data_bisnis', 'data_perkiraan', 'data_resep', 'cara_sop', 'data_produksi', 'luar']).toContain((await client.classifyQuestion('brp kg jahe buat produksi ini?')).intent);
    const extracted = await client.extractEntities({ text: 'Rempah Pagi bulan ini', hariIni: '2026-12-20', produk: [{ id: 'AL', nama: 'Rempah Pagi', alias: [] }], pemesan: [] });
    expect(extracted).toEqual(expect.objectContaining({ periode: expect.any(Array), jumlah: expect.any(Array), ambigu: expect.any(Array) }));
    const asked = await client.askQuestion({ pertanyaan: 'brp kg jahe buat produksi ini?', halaman: 'beranda', intent: 'data_produksi', skor: 0.91, konteks: {} });
    expect(['ok', 'template', 'ditolak']).toContain(asked.status);
    expect(typeof asked.templateGuard).toBe('boolean');
    const explained = await client.explainForecast({ produkId: 'AL', nama: 'Rempah Pagi', perkiraan: 3500, bawah: 2800, atas: 4300, mae: 640, tren: { arah: 'naik', persen: 12, label: 'naik dari biasanya' }, riwayat: [], faktor: [] });
    expect(['ok', 'template']).toContain(explained.status);
    expect(typeof explained.templateGuard).toBe('boolean');
    const insight = await client.summarizeInsights({ mingguan: [{ minggu: '2026-12-14', produkId: 'AL', nama: 'Rempah Pagi', qty: 100 }] });
    expect(['ok', 'template']).toContain(insight.status);
    expect(typeof insight.templateGuard).toBe('boolean');
  });
});
