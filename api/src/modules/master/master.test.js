import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  const config = {
    nodeEnv: 'test',
    adminUsername: 'admin',
    adminPasswordHash: await bcrypt.hash('sandi', 4),
    jwtSecret: 'x'.repeat(32),
    sessionVersion: 1,
    sessionTtlDays: 7,
  };
  app = createApp({ config, db });
  const login = await request(app)
    .post('/api/v1/auth/masuk')
    .send({ username: 'admin', password: 'sandi' });
  cookie = login.headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });
describe('master', () => {
  it('lists products filtered by jenis', async () => {
    await db.query(
      "INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('A', 'A', 'sachet', 1000, true), ('B', 'B', 'kiloan', 2000, true)",
    );
    const response = await request(app).get('/api/v1/produk?jenis=sachet').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      { id: 'A', nama: 'A', jenis: 'sachet', harga: 1000, aktif: true },
    ]);
  });
  it('creates products and rejects duplicates and invalid prices', async () => {
    const produk = { id: 'RP', nama: 'Raga Prima', jenis: 'sachet', harga: 3500 };
    expect(
      (await request(app).post('/api/v1/produk').set('Cookie', cookie).send(produk)).status,
    ).toBe(201);
    expect(
      (await request(app).post('/api/v1/produk').set('Cookie', cookie).send(produk)).status,
    ).toBe(409);
    expect(
      (
        await request(app)
          .post('/api/v1/produk')
          .set('Cookie', cookie)
          .send({ ...produk, harga: -1 })
      ).status,
    ).toBe(400);
  });
  it('updates a product with a reason and records the change', async () => {
    const pemesan = await db.query(
      "INSERT INTO pemesan (kode, nama, area, tipe, aktif) VALUES ('P', 'P', 'P', 'mitra', true) RETURNING id",
    );
    const order = await db.query(
      "INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi) VALUES ('001', $1, '2026-01-01', 'baru', 'belum', 0, 0, '', 1) RETURNING id",
      [pemesan.rows[0].id],
    );
    await db.query(
      "INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, 'RP', 1, 'pcs', 3500)",
      [order.rows[0].id],
    );
    expect(
      (await request(app).patch('/api/v1/produk/RP').set('Cookie', cookie).send({ harga: 4000 }))
        .status,
    ).toBe(400);
    const response = await request(app)
      .patch('/api/v1/produk/RP')
      .set('Cookie', cookie)
      .send({ harga: 4000, alasan: 'Harga baru' });
    expect(response.status).toBe(200);
    expect(response.body.data.harga).toBe(4000);
    expect(
      (await db.query("SELECT harga FROM pesanan_baris WHERE produk_id = 'RP'")).rows[0].harga,
    ).toBe(3500);
    expect(
      (await db.query("SELECT count(*)::int AS jumlah FROM catatan WHERE alasan = 'Harga baru'"))
        .rows[0].jumlah,
    ).toBe(1);
    expect(
      (
        await request(app)
          .patch('/api/v1/produk/tidak-ada')
          .set('Cookie', cookie)
          .send({ harga: 1, alasan: 'x' })
      ).status,
    ).toBe(404);
  });
  it('creates, lists and updates pemesan while preserving the code', async () => {
    expect(
      (
        await request(app)
          .patch('/api/v1/pemesan/bukan-uuid')
          .set('Cookie', cookie)
          .send({ area: 'X', alasan: 'x' })
      ).status,
    ).toBe(400);
    expect((await request(app).get('/api/v1/pemesan?invalid=1').set('Cookie', cookie)).status).toBe(
      400,
    );
    const pemesan = { kode: '0001', nama: 'Warung Senja', area: 'Palembang', tipe: 'kafe' };
    const created = await request(app).post('/api/v1/pemesan').set('Cookie', cookie).send(pemesan);
    expect(created.status).toBe(201);
    expect(
      (await request(app).post('/api/v1/pemesan').set('Cookie', cookie).send(pemesan)).status,
    ).toBe(409);
    const updated = await request(app)
      .patch(`/api/v1/pemesan/${created.body.data.id}`)
      .set('Cookie', cookie)
      .send({ area: 'Prabumulih', alasan: 'Pindah' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      kode: '0001',
      area: 'Prabumulih',
      tujuanOngkirId: null,
    });
    expect(
      (await request(app).get('/api/v1/pemesan').set('Cookie', cookie)).body.data,
    ).toContainEqual(updated.body.data);
  });
  it('lists ingredients and reads and replaces a recipe', async () => {
    await db.query("INSERT INTO pengaturan (kunci, nilai) VALUES ('gramPerSachet', '5')");
    expect(
      (await request(app).get('/api/v1/produk/RP/resep?invalid=1').set('Cookie', cookie)).status,
    ).toBe(400);
    const empty = await request(app).get('/api/v1/produk/RP/resep').set('Cookie', cookie);
    expect(empty.body.data).toMatchObject({
      satuan: 'gram/sachet',
      bahan: [],
      totalGiling: 0,
      totalLuar: 0,
    });
    const saved = await request(app)
      .put('/api/v1/produk/RP/resep')
      .set('Cookie', cookie)
      .send({ bahan: [{ nama: 'Jahe', cara: 'giling', jumlah: 2 }], alasan: 'Resep baru' });
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({ totalGiling: 2, totalLuar: 0 });
    expect(
      (await request(app).get('/api/v1/bahan?cara=giling').set('Cookie', cookie)).body.data,
    ).toContainEqual(expect.objectContaining({ nama: 'Jahe', cara: 'giling' }));
    expect(
      (await request(app).get('/api/v1/produk/RP/resep').set('Cookie', cookie)).body.data,
    ).toEqual(saved.body.data);
    expect(
      (
        await request(app)
          .put('/api/v1/produk/RP/resep')
          .set('Cookie', cookie)
          .send({ bahan: [{ nama: 'Jahe', cara: 'giling', jumlah: 6 }], alasan: 'x' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .put('/api/v1/produk/RP/resep')
          .set('Cookie', cookie)
          .send({ bahan: [], alasan: '' })
      ).status,
    ).toBe(400);
    expect(
      (await request(app).get('/api/v1/produk/unknown/resep').set('Cookie', cookie)).status,
    ).toBe(404);
  });
  it('rejects unknown and duplicate ingredients and invalid kiloan recipes without saving changes', async () => {
    await db.query(
      "INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('KG', 'Kilo', 'kiloan', 1000, true)",
    );
    const bahan = (await db.query("SELECT id FROM bahan WHERE nama = 'Jahe'")).rows[0].id;
    const invalid = [
      [{ bahanId: '00000000-0000-0000-0000-000000000000', jumlah: 1 }],
      [
        { bahanId: bahan, jumlah: 0.4 },
        { bahanId: bahan, jumlah: 0.4 },
      ],
      [{ bahanId: bahan, jumlah: 1.2 }],
      [{ nama: 'Secang', cara: 'luar', jumlah: 0.5 }],
    ];
    for (const baris of invalid) {
      const response = await request(app)
        .put('/api/v1/produk/KG/resep')
        .set('Cookie', cookie)
        .send({ bahan: baris, alasan: 'Uji' });
      expect(response.status).toBe(400);
      expect(response.body.error.fields.bahan).toBeTruthy();
    }
    const response = await request(app).get('/api/v1/produk/KG/resep').set('Cookie', cookie);
    expect(response.body.data).toMatchObject({
      satuan: 'kg/kg',
      bahan: [],
      totalGiling: 0,
      totalLuar: 0,
    });
    expect(
      (await db.query("SELECT count(*)::int AS jumlah FROM bahan WHERE nama = 'Secang'")).rows[0]
        .jumlah,
    ).toBe(0);
  });
});
