import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';

const config = {
  adminUsername: 'admin',
  jwtSecret: 'test-secret-with-at-least-32-characters',
  sessionVersion: 1,
  sessionTtlDays: 7,
  demoMode: false,
  isProduction: false,
};
const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
let db, app, cookie, pemesanId;
beforeAll(async () => {
  db = await resetTestDatabase();
  await seedDemo(db, seedDir);
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
  pemesanId = (await db.query('SELECT id FROM pemesan LIMIT 1')).rows[0].id;
});
afterAll(async () => { await db?.end(); });
describe('pesanan', () => {
  it('menyimpan satu nota untuk permintaan dengan kunci yang sama', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 1000 }] };
    const kirim = () => request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'pesanan-uji').send(pesanan);
    const pertama = await kirim();
    const kedua = await kirim();
    expect(pertama.status).toBe(201);
    expect(kedua.status).toBe(201);
    expect(kedua.body).toEqual(pertama.body);
    expect((await db.query('SELECT count(*)::int AS jumlah FROM pesanan WHERE id = $1', [pertama.body.data.id])).rows[0].jumlah).toBe(1);
  });
  it('memberi nomor berbeda untuk pencatatan bersamaan', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 1 }] };
    const kirim = (kunci) => request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', kunci).send(pesanan);
    const [pertama, kedua] = await Promise.all([kirim('paralel-1'), kirim('paralel-2')]);
    expect([pertama.status, kedua.status]).toEqual([201, 201]);
    expect(pertama.body.data.no).not.toBe(kedua.body.data.no);
  });
  it('membekukan harga saat nota dibuat', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 1 }] };
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'harga-uji').send(pesanan);
    expect(dibuat.status).toBe(201);
    await db.query("UPDATE produk SET harga = harga + 100 WHERE id = 'AL'");
    const detail = await request(app).get(`/api/v1/pesanan/${dibuat.body.data.id}`).set('Cookie', cookie);
    expect(detail.status).toBe(200);
    expect(detail.body.data.total).toBe(dibuat.body.data.total);
  });

  it('memfilter daftar dan mengembalikan metadata halaman', async () => {
    const response = await request(app).get('/api/v1/pesanan').query({ kirim: 'baru', page: 1, limit: 2 }).set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeLessThanOrEqual(2);
    expect(response.body.data.every((pesanan) => pesanan.statusKirim === 'baru')).toBe(true);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 2, total: expect.any(Number), jumlahNilai: expect.any(Number) });
  });
  it('menolak kunci kosong dan produk yang tidak dikenal', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'tidak-ada', qty: 1 }] };
    expect((await request(app).post('/api/v1/pesanan').set('Cookie', cookie).send(pesanan)).status).toBe(400);
    expect((await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'produk-tidak-ada').send(pesanan)).status).toBe(400);
  });

  it('mengembalikan respons sama untuk kunci yang dikirim bersamaan', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 1 }] };
    const kirim = () => request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'kunci-paralel').send(pesanan);
    const [pertama, kedua] = await Promise.all([kirim(), kirim()]);
    expect([pertama.status, kedua.status]).toEqual([201, 201]);
    expect(kedua.body).toEqual(pertama.body);
  });
  it('menyimpan diskon rupiah dan memperingatkan stok yang kurang', async () => {
    const pesanan = { pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 2000 }], diskon: { nilai: 5, satuan: '%' } };
    const response = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'diskon-uji').send(pesanan);
    expect(response.status).toBe(201);
    expect(response.body.data.diskon).toBe(Math.floor(response.body.data.subtotal * 0.05));
    expect(response.body.data.cekStok).toEqual([expect.objectContaining({ produkId: 'AL', cukup: false })]);
  });

});
