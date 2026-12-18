import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';

const fixtureDir = new URL('../../../test/fixtures/unggahan/', import.meta.url);
const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
const validCsv = Buffer.from(
  'no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai,sumber,baris_excel\n999,2026-12-16,0001,AL,500,pcs,3625,1812500,dummy,2\n',
);
let db, app, cookie;
const requestForecast = vi.fn();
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
  app = createApp({ config, db, mlClient: { requestForecast } });
  const login = await request(app)
    .post('/api/v1/auth/masuk')
    .send({ username: 'admin', password: 'sandi' });
  cookie = login.headers['set-cookie'][0];
});
beforeEach(async () => {
  requestForecast.mockReset();
  requestForecast.mockResolvedValue({
    model: 'mock',
    dataSampai: '2026-12-16',
    metrik: {},
    hasil: [{ produkId: 'AL', perkiraan: 500, bawah: 400, atas: 600, mae: 10, status: 'ok' }],
  });
  await seedDemo(db, seedDir);
});
afterAll(async () => {
  await db?.end();
});

describe('unggah', () => {
  it.each(['bukan-spreadsheet.txt', 'tanpa-qty.csv', 'tanggal-rusak.csv'])(
    'rejects invalid fixture %s',
    async (namaFile) => {
      const file = await readFile(new URL(namaFile, fixtureDir));
      const response = await request(app)
        .post('/api/v1/unggahan?mode=simpan')
        .set('Cookie', cookie)
        .attach('file', file, namaFile);
      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe('UPLOAD_INVALID');
      expect(response.body.error.message).toBeTruthy();
    },
  );
  it('previews valid rows without saving them', async () => {
    const before = await db.query('SELECT count(*)::int AS jumlah FROM pesanan');
    const uploadsBefore = await db.query('SELECT count(*)::int AS jumlah FROM unggahan');
    const forecastsBefore = await db.query('SELECT count(*)::int AS jumlah FROM forecast_run');
    const response = await request(app)
      .post('/api/v1/unggahan?mode=pratinjau')
      .set('Cookie', cookie)
      .attach('file', validCsv, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.barisOk).toBe(1);
    expect(response.body.data.notaBaru).toBe(1);
    expect(requestForecast).not.toHaveBeenCalled();
    expect((await db.query('SELECT count(*)::int AS jumlah FROM unggahan')).rows[0]).toEqual(
      uploadsBefore.rows[0],
    );
    expect((await db.query('SELECT count(*)::int AS jumlah FROM forecast_run')).rows[0]).toEqual(
      forecastsBefore.rows[0],
    );
    expect((await db.query('SELECT count(*)::int AS jumlah FROM pesanan')).rows[0]).toEqual(
      before.rows[0],
    );
  });
  it('saves a historical order once and preserves its price and leading zeroes', async () => {
    const upload = () =>
      request(app)
        .post('/api/v1/unggahan?mode=simpan')
        .set('Cookie', cookie)
        .attach('file', validCsv, 'pesanan.csv');
    expect((await upload()).status).toBe(201);
    expect((await upload()).status).toBe(201);
    const orders = await db.query(
      "SELECT p.no AS nomor, m.kode, b.harga FROM pesanan p JOIN pemesan m ON m.id = p.pemesan_id JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE p.no = '999'",
    );
    expect(orders.rows).toEqual([{ nomor: '999', kode: '0001', harga: 3625 }]);
  });
  it('rejects a file above 5 MB', async () => {
    const response = await request(app)
      .post('/api/v1/unggahan')
      .set('Cookie', cookie)
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), 'besar.csv');
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('FILE_TOO_LARGE');
  });
  it('reports a repeated product row without losing valid rows', async () => {
    const duplicate = Buffer.concat([
      validCsv,
      Buffer.from('999,2026-12-16,0001,AL,500,pcs,3625,1812500,dummy,3\n'),
    ]);
    const response = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', duplicate, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.barisDilewati).toBe(1);
    const saved = await db.query('SELECT galat FROM unggahan WHERE id = $1', [
      response.body.data.unggahanId,
    ]);
    expect(saved.rows[0].galat).toEqual([expect.objectContaining({ baris: 3 })]);
  });
  it('lists stored upload history', async () => {
    const response = await request(app).get('/api/v1/unggahan').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data[0]).toHaveProperty('namaFile');
  });
  it('explains a missing column and an unknown product', async () => {
    const missing = await readFile(new URL('tanpa-qty.csv', fixtureDir));
    const rejected = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', missing, 'tanpa-qty.csv');
    expect(rejected.body.error.message).toContain('Qty');
    const partial = Buffer.concat([
      validCsv,
      Buffer.from('998,2026-12-16,0001,TIDAKADA,500,pcs,3625,1812500,dummy,3\n'),
    ]);
    const response = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', partial, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.peringatan[0].pesan).toMatch(/produk/i);
    expect(response.body.data.produkTakDikenal).toEqual([
      { teks: 'TIDAKADA', baris: [3], saran: null },
    ]);
  });
  it('reports the physical CSV line after a quoted multiline value', async () => {
    const csv = Buffer.from(
      'no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai,sumber,baris_excel\n999,2026-12-16,0001,AL,500,pcs,3625,1812500,"dummy\nlain",2\n998,2026-12-16,0001,TIDAKADA,500,pcs,3625,1812500,dummy,4\n',
    );
    const response = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', csv, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.peringatan[0].baris).toBe(4);
  });
  it('refreshes forecasts after saving and keeps the upload if the ML service fails', async () => {
    const upload = () =>
      request(app)
        .post('/api/v1/unggahan?mode=simpan')
        .set('Cookie', cookie)
        .attach('file', validCsv, 'pesanan.csv');
    const response = await upload();
    expect(response.status).toBe(201);
    expect(response.body.data.perkiraan.status).toBe('selesai');
    expect(requestForecast).toHaveBeenCalledOnce();
    expect(
      (await db.query("SELECT count(*)::int AS jumlah FROM forecast_run WHERE model = 'mock'"))
        .rows[0].jumlah,
    ).toBe(2);
    await seedDemo(db, seedDir);
    requestForecast.mockRejectedValueOnce(new Error('ML mati'));
    const failed = await upload();
    expect(failed.status).toBe(201);
    expect(failed.body.data.perkiraan.status).toBe('gagal');
    expect(
      (await db.query("SELECT count(*)::int AS jumlah FROM pesanan WHERE no = '999'")).rows[0]
        .jumlah,
    ).toBe(1);
  });
});
