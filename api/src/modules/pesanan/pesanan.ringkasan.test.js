import { afterAll, beforeAll, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  const pemesan = (await db.query("INSERT INTO pemesan(kode,nama,area,tipe,aktif) VALUES ('RING','Mitra ringkasan','','mitra',true) RETURNING id")).rows[0].id;
  await db.query("INSERT INTO produk(id,nama,jenis,harga,aktif) VALUES ('RING','Produk ringkasan','sachet',100,true),('RING2','Produk ringkasan dua','sachet',50,true)");
  const bulan = (await db.query("SELECT to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM') AS bulan")).rows[0].bulan;
  for (const [nomor, statusKirim, statusBayar, nominalBayar, tanggal] of [
    ['001', 'baru', 'belum', 0, `${bulan}-01`], ['002', 'dikirim', 'sebagian', 200, `${bulan}-02`],
    ['003', 'dikirim', 'lunas', 1000, '2020-01-01'], ['004', 'batal', 'belum', 0, `${bulan}-03`],
  ]) {
    const id = (await db.query('INSERT INTO pesanan(no,pemesan_id,tanggal,status_kirim,status_bayar,diskon,ongkir,kurir,revisi,catatan) VALUES ($1,$2,$3,$4,$5,100,50,\'\',0,\'\') RETURNING id', [nomor, pemesan, tanggal, statusKirim, statusBayar])).rows[0].id;
    await db.query("INSERT INTO pesanan_baris(pesanan_id,produk_id,qty,unit,harga) VALUES ($1,'RING',10,'pcs',100),($1,'RING2',1,'pcs',50)", [id]);
    if (nominalBayar) await db.query("INSERT INTO pembayaran(pesanan_id,tanggal,nominal,cara) VALUES ($1,$2,$3,'tunai')", [id, tanggal, nominalBayar]);
  }
  app = createApp({ db, config: { adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false } });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });
it('meringkas nota unik nonbatal dan sisa pembayaran secara global', async () => {
  const response = await request(app).get('/api/v1/pesanan/ringkasan').set('Cookie', cookie);
  expect(response.status).toBe(200);
  expect(response.body.data).toMatchObject({ belumDikirim: { jumlahNota: 1 }, belumLunas: { jumlahNota: 2, nominal: 1800 }, bulanIni: { jumlahNota: 2, nominal: 2000 } });
});
it('menyaring seluruh tagihan belum lunas termasuk pembayaran sebagian dan ekspor', async () => {
  const response = await request(app).get('/api/v1/pesanan?bayar=belum-lunas&limit=1').set('Cookie', cookie);
  expect(response.status).toBe(200);
  expect(response.body.meta.total).toBe(2);
  expect(response.body.data).toHaveLength(1);
  const exported = await request(app).get('/api/v1/pesanan/export.xlsx?bayar=belum-lunas').set('Cookie', cookie);
  expect(exported.status).toBe(200);
});
it('melindungi ringkasan dengan autentikasi', async () => {
  expect((await request(app).get('/api/v1/pesanan/ringkasan')).status).toBe(401);
});
