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

  it('mencatat koreksi dengan alasan dan menaikkan revisi dalam transaksi', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'koreksi-uji').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 10 }] });
    const id = dibuat.body.data.id;
    const url = `/api/v1/pesanan/${id}`;
    expect((await request(app).patch(url).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 5 }] })).status).toBe(400);
    const response = await request(app).patch(url).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 5 }], alasan: 'Salah ketik' });
    expect(response.status).toBe(200);
    expect(response.body.data.revisi).toBe(1);
    expect(response.body.meta.catatanId).toBeTruthy();
    const catatan = (await db.query('SELECT * FROM catatan WHERE objek_id = $1', [id])).rows;
    expect(catatan).toHaveLength(1);
    expect(catatan[0]).toMatchObject({ alasan: 'Salah ketik', bagian: 'Pesanan', aksi: 'Pesanan dikoreksi' });
    expect(Number(catatan[0].sebelum.baris[0].qty)).toBe(10);
    expect(Number(catatan[0].sesudah.baris[0].qty)).toBe(5);
  });
  it('menolak pembatalan dan koreksi nota yang sudah dikirim', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'dikirim-uji').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 10 }] });
    const id = dibuat.body.data.id;
    await db.query("UPDATE pesanan SET status_kirim = 'dikirim' WHERE id = $1", [id]);
    expect((await request(app).patch(`/api/v1/pesanan/${id}`).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 5 }], alasan: 'Salah' })).status).toBe(409);
    expect((await request(app).post(`/api/v1/pesanan/${id}/batal`).set('Cookie', cookie).send({ alasan: 'Batal' })).status).toBe(409);
  });
  it('mencatat pembatalan dan menolak perubahan selanjutnya', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'batal-uji').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 10 }] });
    const id = dibuat.body.data.id;
    const url = `/api/v1/pesanan/${id}/batal`;
    expect((await request(app).post(url).set('Cookie', cookie).send({})).status).toBe(400);
    expect((await request(app).post(url).set('Cookie', cookie).send({ alasan: 'Mitra membatalkan' })).status).toBe(200);
    expect((await request(app).post(url).set('Cookie', cookie).send({ alasan: 'Mitra membatalkan' })).status).toBe(409);
    expect((await request(app).patch(`/api/v1/pesanan/${id}`).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 5 }], alasan: 'Salah' })).status).toBe(409);
    expect((await db.query("SELECT count(*)::int AS jumlah FROM catatan WHERE objek_id = $1 AND aksi = 'Pesanan dibatalkan'", [id])).rows[0].jumlah).toBe(1);
  });

  it('menghitung ulang status bayar ketika koreksi mengubah total', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'koreksi-bayar').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 2 }] });
    const id = dibuat.body.data.id;
    await db.query("INSERT INTO pembayaran (pesanan_id, tanggal, nominal, cara) VALUES ($1, '2026-12-16', $2, 'transfer')", [id, dibuat.body.data.total / 2]);
    await db.query("UPDATE pesanan SET status_bayar = 'sebagian' WHERE id = $1", [id]);
    const response = await request(app).patch(`/api/v1/pesanan/${id}`).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 1 }], alasan: 'Jumlah salah' });
    expect(response.status).toBe(200);
    expect(response.body.data.statusBayar).toBe('lunas');
  });

});
