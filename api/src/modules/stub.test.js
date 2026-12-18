import { beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../app.js';

const config = {
  nodeEnv: 'test', demoMode: false, mlMode: 'mock', adminUsername: 'admin',
  jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7,
};
let app;
let cookie;
beforeAll(async () => {
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config });
  const login = await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' });
  cookie = login.headers['set-cookie'][0];
});

const endpoints = [
  ['get', '/produk', null],
  ['post', '/produk', { id: 'AL', nama: 'Rempah Pagi', jenis: 'sachet', harga: 2000 }],
  ['patch', '/produk/AL', { harga: 2500, alasan: 'Harga baru' }],
  ['get', '/pemesan', null],
  ['get', '/produk/AL/resep', null],
  ['put', '/produk/AL/resep', { bahan: [{ bahanId: 'bahan', jumlah: 1.6 }], alasan: 'Perubahan' }],
  ['post', '/unggahan', 'upload'],
  ['get', '/gudang', null],
  ['post', '/gudang/hitung-rak', { baris: [{ produkId: 'AL', hitungan: 800, alasan: 'Hitung ulang' }] }],
  ['get', '/perkiraan', null],
  ['get', '/perkiraan/AL', null],
  ['post', '/perkiraan/refresh', null],
  ['get', '/saran-produksi', null],
  ['post', '/hitung-produksi', { mulai: '2026-12-17', sachet: [{ produkId: 'AL', qty: 3000 }], kiloan: [] }],
  ['get', '/laporan/ringkasan', null],
  ['get', '/laporan/pola-pemesan', null],
  ['post', '/ai/tanya', { pertanyaan: 'Apa yang perlu dibuat?', halaman: 'beranda' }],
];

function sendRequest(method, path, { body, auth }) {
  let call = request(app)[method](`/api/v1${path}`);
  if (auth) call = call.set('Cookie', cookie);
  if (body === 'upload') return call.attach('file', Buffer.from('contoh'), 'contoh.csv');
  if (body) return call.send(body);
  return call;
}

describe.each(endpoints)('%s %s', (method, path, body) => {
  it('requires a session', async () => {
    expect((await sendRequest(method, path, { body, auth: false })).status).toBe(401);
  });
  it('returns the standard stub response for valid requests', async () => {
    const response = await sendRequest(method, path, { body, auth: true });
    expect(response.status).toBe(501);
    expect(response.body).toEqual({ error: { code: 'NOT_IMPLEMENTED', message: 'Fitur ini belum dibuat.' } });
  });
  it('rejects malformed requests', async () => {
    let call = request(app)[method](`/api/v1${path}`).set('Cookie', cookie);
    if (method === 'get' || body === null) call = call.query({ invalid: '1' });
    else call = call.send({ invalid: true });
    expect((await call).status).toBe(400);
  });
});
