import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { createHttpMlClient } from './httpMlClient.js';

let server;
let baseUrl;
let lastRequest;
let responseStatus = 200;
let delayMs = 0;
const KEY = 'k'.repeat(32);

const MOCK_RESPONSES = {
  '/ask': { intent: 'data_produksi', skor: 0.91, jawaban: 'Jawaban aman', sumber: ['saran-produksi'], status: 'template', model: 'glm', template_guard: true },
  '/extract': { produk_id: 'AL', pemesan_id: 'p1', area: 'Palembang', periode: [{ dari: '2026-11-01', sampai: '2026-11-30', label: 'bulan lalu' }], jumlah: [{ nilai: 1500, satuan: 'sachet' }], ambigu: [{ jenis: 'produk', kandidat: ['KA', 'ZZ'] }] },
  '/explain': { penjelasan: 'Perkiraan naik.', faktor: ['Tren naik: +12%'], sumber: ['perkiraan'], status: 'ok', model: 'glm', template_guard: true },
  '/insight': { ringkasan: 'Pola stabil.', temuan: [{ produk_id: 'AL', jenis: 'naik', pesan: 'Naik 3 minggu' }], sumber: ['pesanan'], status: 'ok', model: 'glm', template_guard: true },
};
const DEFAULT_FORECAST = { model: 'holt', data_sampai: '2026-12-12', metrik: { mae: 1, wape: 0.2, pembanding: [] }, hasil: [{ produk_id: 'AL', perkiraan: 10, bawah: 8, atas: 12, status: 'ok' }] };

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use(async (req, res) => {
    lastRequest = { headers: req.headers, body: req.body };
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (responseStatus === 503) return res.status(responseStatus).send('Server unavailable');
    if (responseStatus === 502) return res.status(responseStatus).json({ error: { code: 'AI_ERROR' } });
    if (responseStatus !== 200) return res.status(responseStatus).json({ error: { code: responseStatus === 429 ? 'AI_QUOTA' : 'AI_TIMEOUT' } });
    return res.json(MOCK_RESPONSES[req.path] ?? DEFAULT_FORECAST);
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
  it('maps quota, AI error, and invalid contracts', async () => {
    responseStatus = 429;
    await expect(client().askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 429, code: 'AI_QUOTA' });
    responseStatus = 502;
    await expect(client().askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 502, code: 'AI_ERROR' });
    responseStatus = 422;
    await expect(client().requestForecast({ orders: [], horizonHari: 30 })).rejects.toMatchObject({ status: 500, code: 'INTERNAL' });
    responseStatus = 503;
    await expect(client().checkHealth()).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
    responseStatus = 200;
  });
  it('forwards skor and maps template_guard on /ask', async () => {
    const answer = await client().askQuestion({ pertanyaan: 'Berapa stok?', halaman: 'beranda', intent: 'data_produksi', skor: 0.87, konteks: {} });
    expect(lastRequest.body).toMatchObject({ intent: 'data_produksi', skor: 0.87 });
    expect(answer).toMatchObject({ status: 'template', templateGuard: true });
  });
  it('sends master lists without recipes and maps /extract response', async () => {
    const extracted = await client().extractEntities({
      text: 'Omzet Rempah Pagi bulan lalu?',
      hariIni: '2026-12-20',
      produk: [{ id: 'AL', nama: 'Jamu Rempah Pagi', alias: ['rempah unggulan'] }],
      pemesan: [{ id: 'p1', nama: 'Kedai Purnama', area: 'Palembang' }],
    });
    expect(lastRequest.headers['x-internal-key']).toBe(KEY);
    expect(lastRequest.body).toEqual({
      text: 'Omzet Rempah Pagi bulan lalu?',
      hari_ini: '2026-12-20',
      produk: [{ id: 'AL', nama: 'Jamu Rempah Pagi', alias: ['rempah unggulan'] }],
      pemesan: [{ id: 'p1', nama: 'Kedai Purnama', area: 'Palembang' }],
    });
    expect(extracted).toEqual({
      produkId: 'AL',
      pemesanId: 'p1',
      area: 'Palembang',
      periode: [{ dari: '2026-11-01', sampai: '2026-11-30', label: 'bulan lalu' }],
      jumlah: [{ nilai: 1500, satuan: 'sachet' }],
      ambigu: [{ jenis: 'produk', kandidat: ['KA', 'ZZ'] }],
    });
  });
  it('calls /explain with snake_case produk_id and maps template_guard', async () => {
    const explanation = await client().explainForecast({
      produkId: 'AL',
      nama: 'Rempah Pagi',
      perkiraan: 4500,
      bawah: 3000,
      atas: 6000,
      mae: 500,
      tren: { arah: 'naik', persen: 12, label: 'naik dari biasanya' },
      riwayat: [{ bulan: '2026-11', sachet: 4000 }],
      faktor: [],
    });
    expect(lastRequest.body).toMatchObject({ produk_id: 'AL', nama: 'Rempah Pagi', tren: { arah: 'naik', persen: 12, label: 'naik dari biasanya' } });
    expect(explanation).toEqual({
      penjelasan: 'Perkiraan naik.',
      faktor: ['Tren naik: +12%'],
      sumber: ['perkiraan'],
      status: 'ok',
      model: 'glm',
      templateGuard: true,
    });
  });
  it('calls /insight with snake_case produk_id and maps findings', async () => {
    const insight = await client().summarizeInsights({
      mingguan: [{ minggu: '2026-12-07', produkId: 'AL', nama: 'Rempah Pagi', qty: 0 }],
    });
    expect(lastRequest.body).toEqual({
      mingguan: [{ minggu: '2026-12-07', produk_id: 'AL', nama: 'Rempah Pagi', qty: 0 }],
    });
    expect(insight).toEqual({
      ringkasan: 'Pola stabil.',
      temuan: [{ produkId: 'AL', jenis: 'naik', pesan: 'Naik 3 minggu' }],
      sumber: ['pesanan'],
      status: 'ok',
      model: 'glm',
      templateGuard: true,
    });
  });
  it('maps unavailable service and timeouts', async () => {
    await expect(client('http://127.0.0.1:1').checkHealth()).rejects.toMatchObject({ status: 503, code: 'ML_UNAVAILABLE' });
    delayMs = 200;
    await expect(client(baseUrl, 100).requestForecast({ orders: [], horizonHari: 30 })).rejects.toMatchObject({ status: 504, code: 'ML_TIMEOUT' });
    await expect(client(baseUrl, 100).askQuestion({ intent: 'data_produksi' })).rejects.toMatchObject({ status: 504, code: 'AI_TIMEOUT' });
    await expect(client(baseUrl, 100).explainForecast({ produkId: 'AL' })).rejects.toMatchObject({ status: 504, code: 'AI_TIMEOUT' });
    await expect(client(baseUrl, 100).summarizeInsights({ mingguan: [] })).rejects.toMatchObject({ status: 504, code: 'AI_TIMEOUT' });
    delayMs = 0;
  });
});
