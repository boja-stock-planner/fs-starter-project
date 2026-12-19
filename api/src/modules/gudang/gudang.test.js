import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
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
const seedDir = fileURLToPath(
  new URL('../../../../ds/output/sintetis/seed_web', import.meta.url),
);
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  cookie = (
    await request(app)
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin', password: 'sandi' })
  ).headers['set-cookie'][0];
});
beforeEach(async () => {
  await seedDemo(db, seedDir);
  await db.query('DELETE FROM hitung_rak_baris');
  await db.query('DELETE FROM hitung_rak');
});
afterAll(async () => {
  await db?.end();
});
const count = (baris) =>
  request(app)
    .post('/api/v1/gudang/hitung-rak')
    .set('Cookie', cookie)
    .send({ baris });
describe('gudang', () => {
  it('shows an explicit empty state before the first count', async () => {
    const response = await request(app)
      .get('/api/v1/gudang')
      .set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      sudahPernahDihitung: false,
      produk: [],
    });
  });
  it('records a first count including zero, and returns history', async () => {
    const saved = await count([{ produkId: 'AL', hitungan: 0 }]);
    expect(saved.status).toBe(201);
    expect(
      (await request(app).get('/api/v1/gudang').set('Cookie', cookie)).body.data
        .produk,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ produkId: 'AL', isi: 0 }),
      ]),
    );
    expect(
      (
        await request(app)
          .get('/api/v1/gudang/hitung-rak')
          .set('Cookie', cookie)
      ).status,
    ).toBe(200);
  });
  it('subtracts shipped orders after the last count', async () => {
    expect((await count([{ produkId: 'AL', hitungan: 100 }])).status).toBe(201);
    await db.query(
      `INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi, dikirim_pada) SELECT 'test-stok', id, CURRENT_DATE + 1, 'dikirim', 'belum', 0, 0, '', 0, now() + interval '1 day' FROM pemesan LIMIT 1`,
    );
    await db.query(
      `INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) SELECT id, 'AL', 10, 'pcs', 0 FROM pesanan WHERE no = 'test-stok'`,
    );
    const response = await request(app)
      .get('/api/v1/gudang')
      .set('Cookie', cookie);
    expect(response.body.data.produk).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          produkId: 'AL',
          isi: 90,
          rincian: { hitungRak: 100, produksiSelesai: 0, dikirim: 10 },
        }),
      ]),
    );
  });
  it('rejects negative counts, unknown products, and a discrepancy without a reason', async () => {
    expect((await count([{ produkId: 'AL', hitungan: -1 }])).status).toBe(400);
    expect((await count([{ produkId: 'tidak-ada', hitungan: 0 }])).status).toBe(
      400,
    );
    expect((await count([{ produkId: 'AL', hitungan: 10 }])).status).toBe(201);
    expect((await count([{ produkId: 'AL', hitungan: 9 }])).status).toBe(400);
    expect(
      (await count([{ produkId: 'AL', hitungan: 9, alasan: 'Hitung ulang' }]))
        .status,
    ).toBe(201);
  });
  it('adds completed production after the last shelf count', async () => {
    expect((await count([{ produkId: 'AL', hitungan: 100 }])).status).toBe(201);
    const produksi = await db.query("INSERT INTO produksi (kode, mulai, selesai, status, selesai_pada) VALUES ('test-selesai', CURRENT_DATE, CURRENT_DATE, 'selesai', now()) RETURNING id");
    await db.query("INSERT INTO produksi_baris (produksi_id, produk_id, rencana, jadi) VALUES ($1, 'AL', 25, 20)", [produksi.rows[0].id]);
    const response = await request(app).get('/api/v1/gudang').set('Cookie', cookie);
    expect(response.body.data.produk).toEqual(expect.arrayContaining([expect.objectContaining({ produkId: 'AL', isi: 120, rincian: { hitungRak: 100, produksiSelesai: 20, dikirim: 0 } })]));
  });

});
