import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';
import { getTodayWib } from '../../shared/tanggalWib.js';
import { createOngkirClient } from './ongkirClient.js';

let db, app, cookie, pemesanId, tanpaTujuanId, network;
const mockConfig = { ongkirMode: 'mock', ongkirMockSkenario: 'normal', ongkirApiKey: '' };
beforeAll(async () => {
  network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Jaringan dilarang dalam tes.'));
  db = await resetTestDatabase();
  await db.query("INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('S1', 'Sachet Uji', 'sachet', 1000, true), ('K1', 'Bubuk Uji', 'kiloan', 2000, true)");
  const customers = await db.query("INSERT INTO pemesan (kode, nama, area, tipe, aktif, tujuan_ongkir_id, tujuan_ongkir_nama) VALUES ('P1', 'Mitra Padang', 'Padang', 'mitra', true, '501', 'Padang'), ('P2', 'Mitra Bogor', 'Bogor', 'mitra', true, null, null) RETURNING id, kode");
  pemesanId = customers.rows.find((row) => row.kode === 'P1').id;
  tanpaTujuanId = customers.rows.find((row) => row.kode === 'P2').id;
  await db.query("UPDATE pengaturan SET nilai = '\"100\"'::jsonb WHERE kunci = 'asalOngkirId'");
  const config = { nodeEnv: 'test', adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7, ...mockConfig };
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
beforeEach(async () => {
  await db.query('DELETE FROM cache_ongkir');
  app.locals.ongkirClient = createOngkirClient(mockConfig);
  network.mockClear();
});
afterAll(async () => { network.mockRestore(); await db?.end(); });

it('calculates grams from product types and rejects invalid rows', async () => {
  const path = '/api/v1/ongkir/berat';
  const response = await request(app).post(path).set('Cookie', cookie).send({ baris: [{ produkId: 'S1', qty: 1000 }, { produkId: 'K1', qty: 1.25 }] });
  expect(response.status).toBe(200);
  expect(response.body.data.beratGram).toBe(13250);
  for (const baris of [[], [{ produkId: 'K1', qty: 0 }], [{ produkId: 'S1', qty: 1.5 }], [{ produkId: 'MISSING', qty: 1 }]]) {
    expect((await request(app).post(path).set('Cookie', cookie).send({ baris })).status).toBe(400);
  }
  expect(network).not.toHaveBeenCalled();
});

it('reports missing destination and caches mock rates for 24 hours', async () => {
  const missing = await request(app).get('/api/v1/ongkir').query({ pemesanId: tanpaTujuanId, beratGram: 12000 }).set('Cookie', cookie);
  expect(missing.status).toBe(409);
  expect(missing.body.error.message).toMatch(/tujuan.*belum diatur/i);
  const rates = vi.spyOn(app.locals.ongkirClient, 'getTarif');
  const getRate = (beratGram) => request(app).get('/api/v1/ongkir').query({ pemesanId, beratGram }).set('Cookie', cookie);
  const first = await getRate(12000);
  expect(first.status).toBe(200);
  expect(first.body.data).toMatchObject({ tujuan: 'Padang', beratKg: 12, sumber: 'rajaongkir', cache: false, pilihan: expect.any(Array) });
  expect(first.body.data.pilihan.length).toBeGreaterThan(0);
  expect((await getRate(11999)).body.data.cache).toBe(true);
  expect(rates).toHaveBeenCalledTimes(1);
  await db.query("UPDATE cache_ongkir SET waktu = now() - interval '25 hours'");
  expect((await getRate(12000)).body.data.cache).toBe(false);
  expect(rates).toHaveBeenCalledTimes(2);
  expect(network).not.toHaveBeenCalled();
});

it.each([['kunci-salah', 401], ['kuota-habis', 429]])('returns a safe provider error for mock %s', async (skenario, status) => {
  app.locals.ongkirClient = createOngkirClient({ ...mockConfig, ongkirMockSkenario: skenario });
  const response = await request(app).get('/api/v1/ongkir').query({ pemesanId, beratGram: 12000 }).set('Cookie', cookie);
  expect(response.status).toBe(502);
  expect(response.body.error).toMatchObject({ code: 'EXT_API_ERROR', detail: { penyedia: status } });
  expect(response.body.error.message).toMatch(/ongkir manual/i);
  expect(network).not.toHaveBeenCalled();
});

it('keeps the shipping amount saved on an order after later rate checks', async () => {
  const response = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', randomUUID()).send({ pemesanId, tanggal: getTodayWib(), baris: [{ produkId: 'S1', qty: 2 }], ongkir: 12000 });
  expect(response.status).toBe(201);
  expect((await request(app).get('/api/v1/ongkir').query({ pemesanId, beratGram: 12000 }).set('Cookie', cookie)).status).toBe(200);
  const detail = await request(app).get(`/api/v1/pesanan/${response.body.data.id}`).set('Cookie', cookie);
  expect(detail.body.data.ongkir).toBe(12000);
  expect(network).not.toHaveBeenCalled();
});

it('does not return cached rates when ongkir is disabled', async () => {
  const getRate = () => request(app).get('/api/v1/ongkir').query({ pemesanId, beratGram: 12000 }).set('Cookie', cookie);
  expect((await getRate()).status).toBe(200);
  app.locals.ongkirClient = createOngkirClient({ ongkirMode: 'http', ongkirApiKey: '' });
  expect((await getRate()).status).toBe(503);
  expect(network).not.toHaveBeenCalled();
});

it('shares one provider request for concurrent identical rates', async () => {
  const rates = vi.spyOn(app.locals.ongkirClient, 'getTarif');
  const getRate = () => request(app).get('/api/v1/ongkir').query({ pemesanId, beratGram: 12000 }).set('Cookie', cookie);
  const responses = await Promise.all([getRate(), getRate()]);
  expect(responses.map((response) => response.status)).toEqual([200, 200]);
  expect(rates).toHaveBeenCalledTimes(1);
  expect(network).not.toHaveBeenCalled();
});
