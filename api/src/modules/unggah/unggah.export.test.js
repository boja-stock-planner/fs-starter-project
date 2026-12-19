import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { unzipSync, zipSync } from 'fflate';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { createNotaWorkbook, NOTA_METADATA_PATH } from '../../shared/notaSpreadsheet.js';

const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
const config = { adminUsername: 'admin', jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false };
let db, app, cookie, nota;
beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
beforeEach(async () => {
  await seedDemo(db, seedDir);
  const pemesan = (await db.query('SELECT kode, nama, area FROM pemesan LIMIT 1')).rows[0];
  const produk = (await db.query("SELECT id, nama FROM produk WHERE id = 'AL'")).rows[0];
  nota = { 'no': '9999', tanggal: '2037-01-01', pemesanKode: pemesan.kode, pemesanNama: pemesan.nama, area: pemesan.area, statusKirim: 'dikirim', statusBayar: 'belum', dikirimPada: '2037-01-02T00:00:00.000Z', diskon: 0, ongkir: 0, kurir: '', catatan: '', revisi: 0, total: 1000, baris: [{ produkId: produk.id, nama: produk.nama, qty: 10, unit: 'pcs', harga: 100 }], pembayaran: [] };
});
afterAll(async () => { await db?.end(); });
it('menolak ekspor yang kehilangan keterangan nota tanpa mengubah database', async () => {
  const files = unzipSync(createNotaWorkbook([nota]));
  delete files[NOTA_METADATA_PATH];
  const response = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', Buffer.from(zipSync(files)), 'nota.xlsx');
  expect(response.status).toBe(422);
  expect(response.body.error.message).toContain('Keterangan nota tidak ditemukan');
  expect((await db.query('SELECT count(*)::int AS jumlah FROM pesanan WHERE no = $1', [nota.no])).rows[0].jumlah).toBe(0);
});
it('menolak impor kiriman yang melebihi stok setelah hitung rak', async () => {
  const hitung = await db.query("INSERT INTO hitung_rak (waktu, oleh) VALUES (now(), 'admin') RETURNING id");
  await db.query("INSERT INTO hitung_rak_baris (hitung_rak_id, produk_id, catatan_sistem, hitungan) VALUES ($1, 'AL', 0, 0)", [hitung.rows[0].id]);
  const response = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', createNotaWorkbook([nota]), 'nota.xlsx');
  expect(response.status).toBe(422);
  expect(response.body.error.message).toContain('Isi gudang tidak cukup');
  expect((await db.query('SELECT count(*)::int AS jumlah FROM pesanan WHERE no = $1', [nota.no])).rows[0].jumlah).toBe(0);
  expect((await db.query("SELECT isi FROM v_isi_gudang WHERE produk_id = 'AL'")).rows[0].isi).toBe(0);
});
it('menolak keterangan nota yang diubah tanpa mengubah data', async () => {
  const files = unzipSync(createNotaWorkbook([nota]));
  const metadata = JSON.parse(new TextDecoder().decode(files[NOTA_METADATA_PATH]));
  metadata.nota[0].baris[0].harga = 1;
  metadata.nota[0].total = 10;
  files[NOTA_METADATA_PATH] = new TextEncoder().encode(JSON.stringify(metadata));
  const response = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', Buffer.from(zipSync(files)), 'nota.xlsx');
  expect(response.status).toBe(422);
  expect(response.body.error.message).toContain('Keterangan nota tidak cocok');
  expect((await db.query('SELECT count(*)::int AS jumlah FROM pesanan WHERE no = $1', [nota.no])).rows[0].jumlah).toBe(0);
});
it('tidak menimpa nota saat ekspor yang sama diunggah ulang', async () => {
  nota.statusKirim = 'baru';
  nota.dikirimPada = null;
  const file = createNotaWorkbook([nota]);
  const upload = () => request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', file, 'nota.xlsx');
  expect((await upload()).body.data.barisDilewati).toBe(0);
  expect((await upload()).body.data.barisDilewati).toBe(0);
  await db.query("UPDATE pesanan SET kurir = 'diubah' WHERE no = $1", [nota.no]);
  const conflict = await upload();
  expect(conflict.body.data.barisDilewati).toBe(1);
  expect((await db.query('SELECT kurir FROM pesanan WHERE no = $1', [nota.no])).rows[0].kurir).toBe('diubah');
});
it('mengimpor ulang jumlah kiloan pecahan tanpa mengubah harga', async () => {
  await db.query("UPDATE produk SET harga = 3 WHERE id = 'TA'");
  const produk = (await db.query("SELECT id, nama FROM produk WHERE id = 'TA'")).rows[0];
  nota.statusKirim = 'baru';
  nota.dikirimPada = null;
  nota.total = 0.3;
  nota.baris = [{ produkId: produk.id, nama: produk.nama, qty: 0.1, unit: 'kg', harga: 3 }];
  const response = await request(app).post('/api/v1/unggahan?mode=simpan').set('Cookie', cookie).attach('file', createNotaWorkbook([nota]), 'nota.xlsx');
  expect(response.status, JSON.stringify(response.body)).toBe(201);
  const baris = await db.query('SELECT qty::float8, harga FROM pesanan_baris WHERE pesanan_id = (SELECT id FROM pesanan WHERE no = $1)', [nota.no]);
  expect(baris.rows).toEqual([{ qty: 0.1, harga: 3 }]);
});
