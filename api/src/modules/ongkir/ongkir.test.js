import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';

let db, app, disabled, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  const config = { nodeEnv: 'test', adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7, ongkirMode: 'mock', ongkirMockSkenario: 'normal', ongkirApiKey: '' };
  app = createApp({ config, db });
  disabled = createApp({ config: { ...config, ongkirMode: 'http' }, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });

it('searches mock destinations and audits changes to a customer destination', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Jaringan dilarang dalam tes.'));
  try {
    const search = await request(app).get('/api/v1/ongkir/tujuan?cari=padang').set('Cookie', cookie);
    expect(search.status).toBe(200);
    expect(search.body.data).toContainEqual({ id: '501', nama: 'Padang, Sumatera Barat' });
    const created = await request(app).post('/api/v1/pemesan').set('Cookie', cookie).send({ kode: 'TEST-ONGKIR', nama: 'Warung Uji', area: 'Padang', tipe: 'mitra' });
    expect(created.status).toBe(201);
    expect(created.body.data.tujuanOngkirId).toBeNull();
    const id = created.body.data.id;
    const changed = await request(app).patch(`/api/v1/pemesan/${id}`).set('Cookie', cookie).send({ tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat', alasan: 'Tujuan dikonfirmasi' });
    expect(changed.status).toBe(200);
    expect(changed.body.data).toMatchObject({ tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat' });
    const listed = await request(app).get('/api/v1/pemesan').set('Cookie', cookie);
    expect(listed.body.data).toContainEqual(expect.objectContaining({ id, tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat' }));
    expect((await db.query("SELECT count(*)::int AS jumlah FROM catatan WHERE alasan = 'Tujuan dikonfirmasi'")).rows[0].jumlah).toBe(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  } finally { fetchSpy.mockRestore(); }
});

it('requires a signed-in user and a nonempty search term', async () => {
  expect((await request(app).get('/api/v1/ongkir/tujuan?cari=padang')).status).toBe(401);
  expect((await request(app).get('/api/v1/ongkir/tujuan?cari=').set('Cookie', cookie)).status).toBe(400);
});

it('keeps customer saving available when the provider key is empty', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Jaringan dilarang dalam tes.'));
  try {
    expect((await request(disabled).get('/api/v1/ongkir/tujuan?cari=padang').set('Cookie', cookie)).status).toBe(503);
    const response = await request(disabled).post('/api/v1/pemesan').set('Cookie', cookie).send({ kode: 'TANPA-ONGKIR', nama: 'Warung Tanpa Tujuan', area: 'Bogor', tipe: 'mitra' });
    expect(response.status).toBe(201);
    expect(response.body.data.tujuanOngkirId).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  } finally { fetchSpy.mockRestore(); }
});

it('requires both destination ID and name when creating or changing a customer', async () => {
  const customer = { kode: 'PAKAI-TUJUAN', nama: 'Warung Lokasi', area: 'Padang', tipe: 'mitra' };
  expect((await request(app).post('/api/v1/pemesan').set('Cookie', cookie).send({ ...customer, tujuanOngkirId: '501' })).status).toBe(400);
  const created = await request(app).post('/api/v1/pemesan').set('Cookie', cookie).send({ ...customer, tujuanOngkirId: '501', tujuanOngkirNama: 'Padang, Sumatera Barat' });
  expect(created.status).toBe(201);
  expect(created.body.data.tujuanOngkirId).toBe('501');
  expect((await request(app).patch(`/api/v1/pemesan/${created.body.data.id}`).set('Cookie', cookie).send({ tujuanOngkirNama: 'Bogor', alasan: 'Pindah' })).status).toBe(400);
});

it('saves the origin ID as an audited setting', async () => {
  const response = await request(app).patch('/api/v1/pengaturan').set('Cookie', cookie).send({ nilai: { asalOngkirId: '501' }, alasan: 'Asal gudang' });
  expect(response.status).toBe(200);
  expect(response.body.data.asalOngkirId).toBe('501');
  const settings = await request(app).get('/api/v1/pengaturan').set('Cookie', cookie);
  expect(settings.body.data.asalOngkirId).toBe('501');
  expect((await db.query("SELECT count(*)::int AS jumlah FROM catatan WHERE alasan = 'Asal gudang'")).rows[0].jumlah).toBe(1);
});
