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
describe('ekspor dan saran pesanan', () => {
  it('menyarankan rata-rata tiga nota terakhir termasuk produk yang tidak muncul', async () => {
    const pemesan = await db.query("INSERT INTO pemesan (kode, nama, area, tipe, aktif) VALUES ('saran-uji', 'Mitra Saran', 'Kota', 'mitra', true) RETURNING id");
    const id = pemesan.rows[0].id;
    const kosong = await request(app).get('/api/v1/pesanan/saran').query({ pemesanId: id }).set('Cookie', cookie);
    expect(kosong.status).toBe(200);
    expect(kosong.body.data.baris).toEqual([]);
    expect(kosong.body.data.dasar).toMatch(/belum/i);
    for (const [nomor, qty] of [['910', 500], ['911', 1000], ['912', 1500]]) {
      const nota = await db.query("INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi) VALUES ($1, $2, '2026-12-16', 'baru', 'belum', 0, 0, '', 0) RETURNING id", [nomor, id]);
      await db.query("INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, 'AL', $2, 'pcs', 100)", [nota.rows[0].id, qty]);
    }
    const lama = await db.query("INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi) VALUES ('909', $1, '2026-12-15', 'baru', 'belum', 0, 0, '', 0) RETURNING id", [id]);
    await db.query("INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, 'AL', 9000, 'pcs', 100)", [lama.rows[0].id]);
    const batal = await db.query("INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi) VALUES ('913', $1, '2026-12-17', 'batal', 'belum', 0, 0, '', 0) RETURNING id", [id]);
    await db.query("INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, 'AL', 9000, 'pcs', 100)", [batal.rows[0].id]);
    await db.query("INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) SELECT id, 'TA', 4, 'kg', 100 FROM pesanan WHERE no = '912'");
    const response = await request(app).get('/api/v1/pesanan/saran').query({ pemesanId: id }).set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.baris).toEqual(expect.arrayContaining([{ produkId: 'AL', qty: 1000 }, { produkId: 'TA', qty: 1 }]));
    expect(response.body.data.baris).toHaveLength(2);
    expect(response.body.data.notaTerakhir.no).toBe('912');
  });
  it('dapat membaca kembali seluruh ekspor seed tanpa galat', async () => {
    const exported = await request(app).get('/api/v1/pesanan/export.xlsx').set('Cookie', cookie).buffer(true).parse((response, callback) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => callback(null, Buffer.concat(chunks)));
    });
    expect(exported.status, exported.body.toString()).toBe(200);
    const preview = await request(app).post('/api/v1/unggahan?mode=pratinjau').set('Cookie', cookie).attach('file', exported.body, 'semua.xlsx');
    expect(preview.status, JSON.stringify(preview.body)).toBe(201);
    expect(preview.body.data.barisDilewati).toBe(0);
  });
  it('mengekspor dan mengunggah ulang nota dengan total dan pembayaran yang sama', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'export-uji').send({ pemesanId, tanggal: '2037-01-01', baris: [{ produkId: 'AL', qty: 10 }], diskon: { nilai: 5, satuan: '%' }, ongkir: 1234, kurir: 'jne', catatan: 'Uji ekspor' });
    expect(dibuat.status).toBe(201);
    const id = dibuat.body.data.id;
    const pembayaran = await request(app).post(`/api/v1/pesanan/${id}/pembayaran`).set('Cookie', cookie).send({ tanggal: '2037-01-02', nominal: 100, cara: 'transfer' });
    expect(pembayaran.status).toBe(201);
    const sebelum = (await request(app).get(`/api/v1/pesanan/${id}`).set('Cookie', cookie)).body.data;
    const exported = await request(app).get('/api/v1/pesanan/export.xlsx').query({ dari: '2037-01-01', sampai: '2037-01-01' }).set('Cookie', cookie).buffer(true).parse((response, callback) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => callback(null, Buffer.concat(chunks)));
    });
    expect(exported.status, exported.body.toString()).toBe(200);
    expect(exported.headers['content-type']).toMatch(/spreadsheet/);
    await db.query('TRUNCATE pembayaran, pesanan_baris, pesanan CASCADE');
    const upload = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', exported.body, 'nota.xlsx');
    expect(upload.status).toBe(201);
    expect(upload.body.data.barisDilewati).toBe(0);
    const kembali = (await db.query('SELECT id FROM pesanan WHERE no = $1', [sebelum.no])).rows[0];
    const sesudah = (await request(app).get(`/api/v1/pesanan/${kembali.id}`).set('Cookie', cookie)).body.data;
    expect(sesudah).toMatchObject({ 'no': sebelum.no, total: sebelum.total, diskon: sebelum.diskon, ongkir: sebelum.ongkir, kurir: sebelum.kurir, catatan: sebelum.catatan, statusKirim: sebelum.statusKirim, statusBayar: sebelum.statusBayar, baris: sebelum.baris, pembayaran: sebelum.pembayaran });
  });

  it('menandai nota dengan total nol sebagai lunas', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'nota-total-nol').send({ pemesanId, tanggal: '2037-02-01', baris: [{ produkId: 'AL', qty: 1 }], diskon: { nilai: 100, satuan: '%' } });
    expect(dibuat.status).toBe(201);
    expect(dibuat.body.data.total).toBe(0);
    const detail = await request(app).get(`/api/v1/pesanan/${dibuat.body.data.id}`).set('Cookie', cookie);
    expect(detail.body.data.statusBayar).toBe('lunas');
  });

  it('menerima ulang ekspor kosong saat filter tidak menemukan nota', async () => {
    const exported = await request(app).get('/api/v1/pesanan/export.xlsx').query({ dari: '2099-01-01', sampai: '2099-01-02' }).set('Cookie', cookie).buffer(true).parse((response, callback) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => callback(null, Buffer.concat(chunks)));
    });
    expect(exported.status).toBe(200);
    const upload = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', exported.body, 'kosong.xlsx');
    expect(upload.status, JSON.stringify(upload.body)).toBe(201);
    expect(upload.body.data.barisOk).toBe(0);
  });

  it('mengembalikan total kiloan pecahan yang sama dengan detail nota', async () => {
    await db.query("UPDATE produk SET harga = 3 WHERE id = 'TA'");
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'nota-kilo-pecahan').send({ pemesanId, tanggal: '2037-02-01', baris: [{ produkId: 'TA', qty: 0.1 }] });
    expect(dibuat.status).toBe(201);
    const detail = await request(app).get(`/api/v1/pesanan/${dibuat.body.data.id}`).set('Cookie', cookie);
    expect(dibuat.body.data.total).toBe(detail.body.data.total);
  });

});
