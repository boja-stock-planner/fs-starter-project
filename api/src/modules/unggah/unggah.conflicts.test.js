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

describe('unggah conflicts', () => {
  it('reports an order number already used on another date', async () => {
    const conflict = Buffer.from(
      'no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai,sumber,baris_excel\n001,2026-12-16,0001,AL,500,pcs,3625,1812500,dummy,2\n',
    );
    const response = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', conflict, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.peringatan).toContainEqual(
      expect.objectContaining({ baris: 2, pesan: expect.stringMatching(/nota/i) }),
    );
  });
  it('reports existing order conflicts during preview without saving', async () => {
    const conflict = Buffer.from(
      'no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai,sumber,baris_excel\n001,2026-12-16,0001,AL,500,pcs,3625,1812500,dummy,2\n',
    );
    const response = await request(app)
      .post('/api/v1/unggahan?mode=pratinjau')
      .set('Cookie', cookie)
      .attach('file', conflict, 'pesanan.csv');
    expect(response.status).toBe(201);
    expect(response.body.data.notaSudahAda).toBe(1);
    expect(response.body.data.peringatan).toContainEqual(
      expect.objectContaining({ baris: 2, pesan: expect.stringMatching(/nota/i) }),
    );
  });
  it('explains unsupported file extensions', async () => {
    const file = await readFile(new URL('bukan-spreadsheet.txt', fixtureDir));
    const response = await request(app)
      .post('/api/v1/unggahan')
      .set('Cookie', cookie)
      .attach('file', file, 'bukan-spreadsheet.txt');
    expect(response.body.error.message).toMatch(/xlsx.*csv/i);
  });
  it('reports the line number and reason when every row is invalid', async () => {
    const csv = Buffer.from(
      'no_pesan,tanggal,pemesan_kode,produk_id,qty,unit,harga,nilai\n999,bukan-tanggal,0001,AL,500,pcs,3625,1812500\n',
    );
    const response = await request(app)
      .post('/api/v1/unggahan?mode=simpan')
      .set('Cookie', cookie)
      .attach('file', csv, 'rusak.csv');
    expect(response.status).toBe(422);
    expect(response.body.error.detail.galat).toEqual([{ baris: 2, pesan: 'Tanggal tidak valid.' }]);
  });
});
