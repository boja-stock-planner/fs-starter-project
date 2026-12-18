import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { calculatePlan } from './hitung.service.js';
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
beforeEach(async () => seedDemo(db, seedDir));
afterAll(async () => {
  await db?.end();
});
const calculate = (body) =>
  request(app).post('/api/v1/hitung-produksi').set('Cookie', cookie).send(body);
describe('hitung', () => {
  it('uses the seeded packaging category and exposes it to recipe editing', async () => {
    const { rows } = await db.query(
      "SELECT cara FROM bahan WHERE nama = 'Kemasan sachet'",
    );
    expect(rows[0].cara).toBe('kemasan');
    const response = await request(app)
      .get('/api/v1/bahan?cara=kemasan')
      .set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toContainEqual(
      expect.objectContaining({ nama: 'Kemasan sachet', cara: 'kemasan' }),
    );
    const saved = await request(app).put('/api/v1/produk/AL/resep').set('Cookie', cookie).send({ bahan: [{ nama: 'Kantong teh', cara: 'kemasan', jumlah: 1 }], alasan: 'Kemasan baru' });
    expect(saved.status).toBe(200);
    expect(saved.body.data).toMatchObject({ totalLuar: 0, bahan: [expect.objectContaining({ nama: 'Kantong teh', cara: 'kemasan' })] });
  });
  it('defaults the start date to Jakarta today at 01:00 WIB', async () => {
    const plan = await calculatePlan(
      db,
      { sachet: [{ produkId: 'AL', qty: 1500 }], kiloan: [] },
      new Date('2026-12-31T18:00:00Z'),
    );
    expect(plan.jadwal.mulai).toBe('2027-01-01');
  });
  it('calculates ingredients and schedule from recipes and current settings', async () => {
    const body = {
      mulai: '2026-12-17',
      sachet: [{ produkId: 'AL', qty: 1500 }],
      kiloan: [],
    };
    const first = await calculate(body);
    expect(first.status).toBe(200);
    expect(first.body.data.totalSachet).toBe(1500);
    expect(first.body.data.giling.length).toBeGreaterThan(0);
    await db.query(
      `UPDATE pengaturan SET nilai = '1'::jsonb WHERE kunci = 'gilingKgPerHari'`,
    );
    const second = await calculate(body);
    expect(second.body.data.jadwal.hariGiling).toBeGreaterThan(
      first.body.data.jadwal.hariGiling,
    );
  });
  it('rejects missing recipes and handles kiloan alongside sachets', async () => {
    const { rows } = await db.query(
      "SELECT id FROM produk WHERE jenis = 'kiloan' AND aktif LIMIT 1",
    );
    const body = {
      mulai: '2026-12-17',
      sachet: [{ produkId: 'AL', qty: 1500 }],
      kiloan: [{ produkId: rows[0].id, ['kg']: 4 }],
    };
    const response = await calculate(body);
    expect(response.status).toBe(200);
    expect(response.body.data.bubukKg).toBeGreaterThan(4);
    expect(response.body.data.teksWa).toContain('kg');
    await db.query("DELETE FROM resep_bahan WHERE produk_id = 'AL'");
    const missing = await calculate(body);
    expect(missing.status).toBe(409);
    expect(missing.body.error.detail.produkTanpaResep).toContain('AL');
  });
  it('rejects unknown products and empty amounts', async () => {
    expect((await calculate({ sachet: [], kiloan: [] })).status).toBe(400);
    expect(
      (
        await calculate({
          sachet: [{ produkId: 'unknown', qty: 500 }],
          kiloan: [],
        })
      ).status,
    ).toBe(400);
  });
});
