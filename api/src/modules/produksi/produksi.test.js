import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';

const config = { adminUsername: 'admin', jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false };
const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  await seedDemo(db, seedDir);
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
afterAll(async () => { await db?.end(); });
describe('produksi', () => {
  it('menyimpan tanggal selesai yang sama dengan hitung dan mencegah duplikasi', async () => {
    const hitung = await request(app).post('/api/v1/hitung-produksi').set('Cookie', cookie).send({ mulai: '2026-12-22', sachet: [{ produkId: 'SA', qty: 1500 }], kiloan: [] });
    expect(hitung.status).toBe(200);
    const produksi = { mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }] };
    const kirim = () => request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'produksi-uji').send(produksi);
    const [pertama, kedua] = await Promise.all([kirim(), kirim()]);
    expect(pertama.status).toBe(201);
    expect(kedua.body).toEqual(pertama.body);
    expect(pertama.body.data.selesai).toBe(hitung.body.data.jadwal.selesai);
    expect((await db.query('SELECT count(*)::int AS jumlah FROM produksi WHERE id = $1', [pertama.body.data.id])).rows[0].jumlah).toBe(1);
  });
  it('mengunci nomor produksi saat rencana dibuat bersamaan', async () => {
    const produksi = { mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }] };
    const kirim = (kunci) => request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', kunci).send(produksi);
    const [pertama, kedua] = await Promise.all([kirim('produksi-paralel-1'), kirim('produksi-paralel-2')]);
    expect([pertama.status, kedua.status]).toEqual([201, 201]);
    expect(pertama.body.data.kode).not.toBe(kedua.body.data.kode);
  });
  it('hanya mengubah rencana yang masih direncanakan dengan alasan', async () => {
    const dibuat = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'ubah-produksi').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }] });
    expect(dibuat.status).toBe(201);
    const url = `/api/v1/produksi/${dibuat.body.data.id}`;
    const ubah = { mulai: '2026-12-23', baris: [{ produkId: 'SA', rencana: 1000 }] };
    expect((await request(app).patch(url).set('Cookie', cookie).send(ubah)).status).toBe(400);
    expect((await request(app).patch(url).set('Cookie', cookie).send({ ...ubah, alasan: 'Ubah rencana' })).status).toBe(200);
    expect((await db.query('SELECT count(*)::int AS jumlah FROM catatan WHERE objek_id = $1', [dibuat.body.data.id])).rows[0].jumlah).toBe(1);
    await db.query("UPDATE produksi SET status = 'dibuat' WHERE id = $1", [dibuat.body.data.id]);
    expect((await request(app).patch(url).set('Cookie', cookie).send({ ...ubah, alasan: 'Ubah lagi' })).status).toBe(409);
  });
  it('memfilter daftar berdasarkan bulan', async () => {
    const response = await request(app).get('/api/v1/produksi?bulan=2026-12').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
  });
  it('memakai jadwal yang sama saat rencana memuat produk kiloan', async () => {
    const hitung = await request(app).post('/api/v1/hitung-produksi').set('Cookie', cookie).send({ mulai: '2026-12-22', sachet: [{ produkId: 'SA', qty: 1500 }], kiloan: [{ produkId: 'TA', ['kg']: 4 }] });
    expect(hitung.status).toBe(200);
    const produksi = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'produksi-kiloan').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }, { produkId: 'TA', rencana: 4 }] });
    expect(produksi.status).toBe(201);
    expect(produksi.body.data.selesai).toBe(hitung.body.data.jadwal.selesai);
  });

});
