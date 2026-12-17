import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';

const writer = vi.hoisted(() => ({ shouldFail: false }));
vi.mock('../../shared/catatanWriter.js', async (importOriginal) => {
  const original = await importOriginal();
  return {
    recordCatatan: (...args) =>
      writer.shouldFail
        ? Promise.reject(new Error('catatan gagal'))
        : original.recordCatatan(...args),
  };
});
const config = {
  adminUsername: 'admin',
  jwtSecret: 'test-secret-with-at-least-32-characters',
  sessionVersion: 1,
  sessionTtlDays: 7,
  demoMode: false,
  isProduction: false,
};
const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  const login = await request(app)
    .post('/api/v1/auth/masuk')
    .send({ username: 'admin', password: 'sandi' });
  cookie = login.headers['set-cookie'][0];
});
beforeEach(async () => {
  writer.shouldFail = false;
  await seedDemo(db, seedDir);
});
afterAll(async () => {
  await db?.end();
});

describe('pengaturan', () => {
  it('requires a session and returns seed values to the admin', async () => {
    expect((await request(app).get('/api/v1/pengaturan')).status).toBe(401);
    const response = await request(app).get('/api/v1/pengaturan').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      gilingKgPerHari: 30,
      hariKerja: [1, 2, 3, 4, 5, 6],
    });
  });
  it('updates only changed keys and records the session admin', async () => {
    const response = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { gilingKgPerHari: 40 }, alasan: 'Mesin baru' });
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ gilingKgPerHari: 40, susutGiling: 10 });
    const { rows } = await db.query(
      'SELECT bagian, aksi, sebelum, sesudah, alasan, oleh FROM catatan ORDER BY id DESC LIMIT 1',
    );
    expect(rows[0]).toEqual({
      bagian: 'Pengaturan',
      aksi: 'Angka dasar diubah',
      sebelum: { gilingKgPerHari: 30 },
      sesudah: { gilingKgPerHari: 40 },
      alasan: 'Mesin baru',
      oleh: 'admin',
    });
  });
  it('reports missing reason and multiple invalid fields', async () => {
    const missing = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { gilingKgPerHari: 40 } });
    expect(missing.status).toBe(400);
    expect(missing.body.error.fields.alasan).toBe('Alasan wajib diisi.');
    const invalid = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { susutGiling: 100, hariKerja: [] }, alasan: 'x' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.fields).toMatchObject({
      susutGiling: expect.any(String),
      hariKerja: expect.any(String),
    });
    const unknown = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { kapasitasOven: 3 }, alasan: 'x' });
    expect(unknown.status).toBe(400);
  });
  it('does not write catatan for equal values', async () => {
    const before = await db.query('SELECT count(*)::int AS jumlah FROM catatan');
    const response = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { gilingKgPerHari: 30 }, alasan: 'x' });
    expect(response.status).toBe(200);
    const after = await db.query('SELECT count(*)::int AS jumlah FROM catatan');
    expect(after.rows[0]).toEqual(before.rows[0]);
  });
  it('rolls back an update if catatan fails', async () => {
    writer.shouldFail = true;
    const response = await request(app)
      .patch('/api/v1/pengaturan')
      .set('Cookie', cookie)
      .send({ nilai: { gilingKgPerHari: 40 }, alasan: 'x' });
    expect(response.status).toBe(500);
    const after = await request(app).get('/api/v1/pengaturan').set('Cookie', cookie);
    expect(after.body.data.gilingKgPerHari).toBe(30);
  });
});
