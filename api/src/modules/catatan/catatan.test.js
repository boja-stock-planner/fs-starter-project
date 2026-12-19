import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';

const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
const config = { adminUsername: 'admin', jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false };
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  await seedDemo(db, seedDir);
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });
describe('catatan', () => {
  it('menampilkan koreksi nota, batal produksi, pengaturan, dan master secara terbaca', async () => {
    const pemesanId = (await db.query('SELECT id FROM pemesan LIMIT 1')).rows[0].id;
    const nota = await request(app).post('/api/v1/pesanan').set('Cookie', cookie).set('Idempotency-Key', 'catatan-nota').send({ pemesanId, tanggal: '2026-12-16', baris: [{ produkId: 'AL', qty: 10 }] });
    expect((await request(app).patch(`/api/v1/pesanan/${nota.body.data.id}`).set('Cookie', cookie).send({ baris: [{ produkId: 'AL', qty: 5 }], alasan: 'Salah ketik' })).status).toBe(200);
    const produksi = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'catatan-produksi').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 500 }] });
    expect((await request(app).post(`/api/v1/produksi/${produksi.body.data.id}/batal`).set('Cookie', cookie).send({ alasan: 'Rencana batal' })).status).toBe(200);
    expect((await request(app).patch('/api/v1/pengaturan').set('Cookie', cookie).send({ nilai: { gilingKgPerHari: 31 }, alasan: 'Kapasitas baru' })).status).toBe(200);
    expect((await request(app).patch('/api/v1/produk/AL').set('Cookie', cookie).send({ nama: 'Nama Baru', alasan: 'Nama diperbaiki' })).status).toBe(200);
    const response = await request(app).get('/api/v1/catatan').query({ limit: 100 }).set('Cookie', cookie);
    expect(response.status).toBe(200);
    for (const aksi of ['Pesanan dikoreksi', 'Produksi dibatalkan', 'Angka dasar diubah', 'Diubah']) {
      const record = response.body.data.find((row) => row.aksi === aksi);
      expect(record).toBeDefined();
      expect(record.ringkas).toBeTruthy();
      expect(record.ringkas).not.toContain('[object Object]');
    }
    const koreksi = response.body.data.find((row) => row.aksi === 'Pesanan dikoreksi');
    expect(koreksi.ringkas).toContain('10');
    expect(koreksi.ringkas).toContain('5');
  });
  it('memfilter dan memaginasi catatan', async () => {
    const response = await request(app).get('/api/v1/catatan').query({ bagian: 'Pesanan', page: 1, limit: 1 }).set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].bagian).toBe('Pesanan');
    expect(response.body.meta).toMatchObject({ page: 1, limit: 1, total: expect.any(Number) });
  });
  it('menolak update dan delete tabel catatan', async () => {
    const id = (await db.query('SELECT id FROM catatan LIMIT 1')).rows[0].id;
    await expect(db.query('UPDATE catatan SET alasan = $2 WHERE id = $1', [id, 'ubah'])).rejects.toThrow('catatan bersifat append-only');
    await expect(db.query('DELETE FROM catatan WHERE id = $1', [id])).rejects.toThrow('catatan bersifat append-only');
  });
  it('menampilkan perubahan master pada bagian Produk', async () => {
    const response = await request(app).get('/api/v1/catatan').query({ bagian: 'Produk' }).set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data[0].ringkas).toContain('Nama:');
    expect(response.body.data[0].ringkas).toContain('Nama Baru');
    expect(response.body.data[0].sebelum).toBeTruthy();
    expect(response.body.data[0].sesudah).toBeTruthy();
    expect((await request(app).get('/api/v1/catatan?limit=101').set('Cookie', cookie)).status).toBe(400);
  });

});
