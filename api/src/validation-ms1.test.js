import { afterAll, beforeAll, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../test/dbTestSetup.js';
import { createApp } from './app.js';

let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  const config = {
    adminUsername: 'admin',
    adminPasswordHash: await bcrypt.hash('sandi', 4),
    jwtSecret: 'test-secret-with-at-least-32-characters',
    sessionVersion: 1,
    sessionTtlDays: 7,
    demoMode: false,
    isProduction: false,
  };
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => db?.end());

it('rejects malformed bodies on every write endpoint', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  const endpoints = [
    ['post', '/auth/masuk'], ['post', '/auth/keluar'],
    ['post', '/ai/tanya'], ['post', '/hitung-produksi'], ['post', '/perkiraan/refresh'],
    ['post', '/produk'], ['patch', '/produk/AL'], ['put', '/produk/AL/resep'],
    ['post', '/pemesan'], ['patch', `/pemesan/${id}`],
    ['post', '/gudang/hitung-rak'], ['patch', '/pengaturan'],
    ['post', '/pesanan'], ['patch', `/pesanan/${id}`],
    ['post', `/pesanan/${id}/batal`], ['post', `/pesanan/${id}/kirim`],
    ['post', `/pesanan/${id}/pembayaran`], ['post', '/produksi'],
    ['patch', `/produksi/${id}`], ['post', `/produksi/${id}/mulai`],
    ['post', `/produksi/${id}/selesai`], ['post', `/produksi/${id}/batal`],
    ['post', `/produksi/${id}/catatan`],
  ];
  for (const [method, path] of endpoints) {
    const response = await request(app)[method](`/api/v1${path}`)
      .set('Cookie', cookie).set('Idempotency-Key', 'validation-test')
      .send({ tidakDikenal: 1 });
    expect(response.status, `${method.toUpperCase()} ${path}`).toBe(400);
  }
  const upload = await request(app).post('/api/v1/unggahan').set('Cookie', cookie)
    .field('tidakDikenal', '1').attach('file', Buffer.from('test'), 'test.csv');
  expect(upload.status, 'POST /unggahan').toBe(400);
});
