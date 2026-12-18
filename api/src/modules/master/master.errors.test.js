import { afterAll, beforeAll, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  const config = { nodeEnv: 'test', adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7 };
  app = createApp({ config, db });
  const login = await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' });
  cookie = login.headers['set-cookie'][0];
  await db.query("INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('RP', 'Raga Prima', 'sachet', 3500, true)");
  await db.query("INSERT INTO pengaturan (kunci, nilai) VALUES ('gramPerSachet', '5')");
});
afterAll(async () => { await db?.end(); });
it('describes a duplicate product code', async () => {
  const response = await request(app).post('/api/v1/produk').set('Cookie', cookie).send({ id: 'RP', nama: 'Raga Prima', jenis: 'sachet', harga: 3500 });
  expect(response.status).toBe(409);
  expect(response.body.error.fields.id).toBe('Sudah dipakai');
});
it('describes a recipe that exceeds the sachet weight', async () => {
  const response = await request(app).put('/api/v1/produk/RP/resep').set('Cookie', cookie).send({ bahan: [{ nama: 'Jahe', cara: 'giling', jumlah: 6.2 }], alasan: 'Uji' });
  expect(response.status).toBe(400);
  expect(response.body.error.message).toBe('Total bahan giling 6,2 g melebihi berat sachet 5 g.');
  expect(response.body.error.fields.bahan).toBe('Total melebihi berat sachet');
});
