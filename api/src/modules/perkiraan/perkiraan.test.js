import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { createMockMlClient } from '../../shared/mlClient/mockMlClient.js';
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
  app = createApp({
    config,
    db,
    mlClient: createMockMlClient({ mlMockSkenario: 'mati' }),
  });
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
describe('perkiraan', () => {
  it('keeps the last run available when refresh is unavailable', async () => {
    const before = await request(app)
      .get('/api/v1/perkiraan')
      .set('Cookie', cookie);
    expect(before.status).toBe(200);
    expect(before.body.data.run.id).toBeTruthy();
    const refresh = await request(app)
      .post('/api/v1/perkiraan/refresh')
      .set('Cookie', cookie);
    expect(refresh.status).toBe(503);
    expect(refresh.body.error.code).toBe('ML_UNAVAILABLE');
    const after = await request(app)
      .get('/api/v1/perkiraan')
      .set('Cookie', cookie);
    expect(after.body.data.run.id).toBe(before.body.data.run.id);
  });
  it('returns product history and reports unknown products', async () => {
    expect(
      (await request(app).get('/api/v1/perkiraan/AL').set('Cookie', cookie))
        .body.data.riwayat,
    ).toBeInstanceOf(Array);
    expect(
      (
        await request(app)
          .get('/api/v1/perkiraan/tidak-ada')
          .set('Cookie', cookie)
      ).status,
    ).toBe(404);
  });
  it('rejects an empty ML response without replacing the stored run', async () => {
    const before = await request(app)
      .get('/api/v1/perkiraan')
      .set('Cookie', cookie);
    app.locals.mlClient = {
      requestForecast: async () => ({
        model: 'mock',
        dataSampai: '2026-11-30',
        metrik: {},
        hasil: [],
      }),
    };
    const response = await request(app)
      .post('/api/v1/perkiraan/refresh')
      .set('Cookie', cookie);
    expect(response.status).toBe(503);
    expect(
      (await request(app).get('/api/v1/perkiraan').set('Cookie', cookie)).body
        .data.run.id,
    ).toBe(before.body.data.run.id);
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'mati' });
  });
  it('refreshes and stores the run from the ML client', async () => {
    app.locals.mlClient = createMockMlClient();
    const response = await request(app)
      .post('/api/v1/perkiraan/refresh')
      .set('Cookie', cookie);
    expect(response.status).toBe(202);
    expect(response.body.data).toMatchObject({
      model: 'mock',
      status: 'selesai',
    });
    expect(
      (await request(app).get('/api/v1/perkiraan').set('Cookie', cookie)).body
        .data.run.id,
    ).toBe(response.body.data.runId);
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'mati' });
  });
  it('explains a forecast with normalized tren object and skips ML for data_kurang', async () => {
    await db.query(`UPDATE forecast SET tren = '"naik"'::jsonb WHERE produk_id = 'AL'`);
    const mock = createMockMlClient();
    const explainForecast = vi.fn(mock.explainForecast);
    app.locals.mlClient = { ...mock, explainForecast };
    const response = await request(app).get('/api/v1/perkiraan/AL/penjelasan').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      produkId: 'AL',
      status: 'template',
      templateGuard: false,
      tren: { arah: 'naik', persen: null, label: 'naik dari biasanya' },
      penjelasan: expect.any(String),
      faktor: expect.any(Array),
      sumber: expect.any(Array),
    });
    expect(explainForecast.mock.calls[0][0].tren).toEqual({ arah: 'naik', persen: null, label: 'naik dari biasanya' });
    expect((await request(app).get('/api/v1/perkiraan/tidak-ada/penjelasan').set('Cookie', cookie)).status).toBe(404);
    explainForecast.mockClear();
    await db.query("UPDATE forecast SET status = 'data_kurang', perkiraan = NULL, bawah = NULL, atas = NULL WHERE produk_id = 'AL'");
    const insufficient = await request(app).get('/api/v1/perkiraan/AL/penjelasan').set('Cookie', cookie);
    expect(insufficient.status).toBe(200);
    expect(insufficient.body.data.status).toBe('data_kurang');
    expect(explainForecast).not.toHaveBeenCalled();
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'ai-gagal' });
    expect((await request(app).get('/api/v1/perkiraan/BE/penjelasan').set('Cookie', cookie)).status).toBe(502);
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'kuota-habis' });
    expect((await request(app).get('/api/v1/perkiraan/BE/penjelasan').set('Cookie', cookie)).status).toBe(429);
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'mati' });
  });
});
