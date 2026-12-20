import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';

let db, app, cookie, pemesanId;
beforeAll(async () => {
  db = await resetTestDatabase();
  const customer = await db.query("INSERT INTO pemesan (kode, nama, area, tipe, aktif) VALUES ('P-PEC', 'Mitra Pecahan', 'Padang', 'mitra', true) RETURNING id");
  pemesanId = customer.rows[0].id;
  await db.query("INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('S1', 'Rempah, Gula Aren', 'sachet', 500, true), ('K1', 'Bubuk Ganjil', 'kiloan', 201, true), ('K2', 'Bubuk Mikro', 'kiloan', 3, true)");
  app = createApp({ db, config: { adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false } });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });

describe('idempotensi pembayaran lanjutan dan reproduksi pecahan rupiah', () => {
  it('mencegah duplikasi pada retry pembayaran paralel dan menolak penggunaan ulang kunci lintas nota atau metadata', async () => {
    const buatNota = (kunci) => request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', kunci).send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'S1', qty: 4 }] });
    const notaPertama = (await buatNota('nota-idem-a')).body.data.id;
    const notaKedua = (await buatNota('nota-idem-b')).body.data.id;
    const payload = { tanggal: '2026-12-18', nominal: 500, cara: 'transfer' };
    const kirim = (orderId, key, body = payload) => request(app).post(`/api/v1/pesanan/${orderId}/pembayaran`).set('Cookie', cookie).set('Idempotency-Key', key).send(body);
    const [pertama, kedua] = await Promise.all([kirim(notaPertama, 'bayar-paralel-key'), kirim(notaPertama, 'bayar-paralel-key')]);
    expect([pertama.status, kedua.status]).toEqual([201, 201]);
    expect(kedua.body).toEqual(pertama.body);
    expect((await kirim(notaPertama, 'bayar-paralel-key', { ...payload, tanggal: '2026-12-19' })).status).toBe(409);
    expect((await kirim(notaPertama, 'bayar-paralel-key', { ...payload, cara: 'tunai' })).status).toBe(409);
    expect((await kirim(notaKedua, 'bayar-paralel-key')).status).toBe(409);
    const legacy = await request(app).post(`/api/v1/pesanan/${notaPertama}/pembayaran`).set('Cookie', cookie).send({ tanggal: '2026-12-19', nominal: 250, cara: 'tunai' });
    expect(legacy.status).toBe(201);
    const rows = await db.query('SELECT count(*)::int AS jumlah, sum(nominal)::int AS total FROM pembayaran WHERE pesanan_id = $1', [notaPertama]);
    expect(rows.rows[0]).toEqual({ jumlah: 2, total: 750 });
  });

  it('mereproduksi pecahan rupiah dari qty kg desimal tanpa mengubah pembulatan: sisa pecahan tidak dapat dilunasi dengan nominal integer', async () => {
    const notaPecahan = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'repro-pecahan-1').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'K1', qty: 0.5 }] });
    expect(notaPecahan.status).toBe(201);
    expect(notaPecahan.body.data).toMatchObject({ subtotal: 100.5, diskon: 0, total: 100.5 });
    const id = notaPecahan.body.data.id;
    const bayarBulat = await request(app).post(`/api/v1/pesanan/${id}/pembayaran`).set('Cookie', cookie).set('Idempotency-Key', 'repro-bayar-100').send({ tanggal: '2026-12-18', nominal: 100, cara: 'transfer' });
    expect(bayarBulat.status).toBe(201);
    expect(bayarBulat.body.data).toEqual({ dibayar: 100, sisa: 0.5, statusBayar: 'sebagian' });
    const bayarPecahan = await request(app).post(`/api/v1/pesanan/${id}/pembayaran`).set('Cookie', cookie).set('Idempotency-Key', 'repro-bayar-pecahan').send({ tanggal: '2026-12-18', nominal: 0.5, cara: 'transfer' });
    expect(bayarPecahan.status).toBe(400);
    const bayarLebih = await request(app).post(`/api/v1/pesanan/${id}/pembayaran`).set('Cookie', cookie).set('Idempotency-Key', 'repro-bayar-lebih').send({ tanggal: '2026-12-18', nominal: 1, cara: 'transfer' });
    expect(bayarLebih.status).toBe(400);
    const detail = await request(app).get(`/api/v1/pesanan/${id}`).set('Cookie', cookie);
    expect(detail.body.data).toMatchObject({ total: 100.5, statusBayar: 'sebagian' });
  });

  it('mereproduksi diskon floor di atas subtotal pecahan dan presisi kg tanpa batas desimal', async () => {
    const notaDiskon = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'repro-pecahan-diskon').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'K1', qty: 0.5 }], diskon: { nilai: 10, satuan: '%' } });
    expect(notaDiskon.status).toBe(201);
    expect(notaDiskon.body.data).toMatchObject({ subtotal: 100.5, diskon: 10, total: 90.5 });
    const notaPresisi = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'repro-presisi-kg').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'K2', qty: 0.3333 }] });
    expect(notaPresisi.status).toBe(201);
    expect(notaPresisi.body.data.subtotal).toBeCloseTo(0.9999, 4);
    expect(notaPresisi.body.data.total).toBeCloseTo(0.9999, 4);
  });

  it('mengembalikan field terstruktur namaProduk dan jumlahProduk pada daftar tanpa memecah koma', async () => {
    const dibuat = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'daftar-terstruktur').send({
      pemesanId, tanggal: '2026-12-20',
      baris: [{ produkId: 'S1', qty: 1000 }, { produkId: 'K1', qty: 1 }, { produkId: 'K2', qty: 0.5 }],
    });
    expect(dibuat.status).toBe(201);
    const daftar = await request(app).get('/api/v1/pesanan').query({ dari: '2026-12-20', sampai: '2026-12-20' }).set('Cookie', cookie);
    expect(daftar.status).toBe(200);
    const baris = daftar.body.data.find((row) => row.id === dibuat.body.data.id);
    expect(baris).toMatchObject({
      namaProduk: ['Bubuk Ganjil', 'Bubuk Mikro', 'Rempah, Gula Aren'],
      jumlahProduk: 3,
      totalSachet: 1000,
      totalKg: 1.5,
    });
  });
});
