import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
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
describe('saran', () => {
  it('uses recorded stock and returns explanatory calculation steps', async () => {
    const response = await request(app)
      .get('/api/v1/saran-produksi')
      .set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.produk.length).toBeGreaterThan(0);
    expect(response.body.data.produk[0].alasan.langkah).toBeInstanceOf(Array);
  });
  it('does not invent advice when stock has never been counted', async () => {
    await db.query('DELETE FROM hitung_rak_baris');
    await db.query('DELETE FROM hitung_rak');
    const response = await request(app)
      .get('/api/v1/saran-produksi')
      .set('Cookie', cookie);
    expect(
      response.body.data.produk.every(
        (row) => row.status === 'belum-hitung' && row.perlu === null,
      ),
    ).toBe(true);
  });
});
