import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { createApp } from '../../app.js';
import { createOngkirClient } from '../ongkir/ongkirClient.js';

let db, app, cookie, id, network;
const mockConfig = { ongkirMode: 'mock', ongkirMockSkenario: 'normal', ongkirApiKey: '' };
beforeAll(async () => {
  network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Jaringan dilarang dalam tes.'));
  db = await resetTestDatabase();
  const customer = await db.query("INSERT INTO pemesan (kode, nama, area, tipe, aktif) VALUES ('P1', 'Mitra', 'Padang', 'mitra', true) RETURNING id");
  const order = await db.query("INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi, catatan) VALUES ('001', $1, '2026-12-20', 'baru', 'belum', 0, 0, '', 0, '') RETURNING id", [customer.rows[0].id]);
  id = order.rows[0].id;
  app = createApp({ db, config: { nodeEnv: 'test', adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7, ...mockConfig } });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
beforeEach(async () => { await db.query("UPDATE pesanan SET status_kirim = 'baru' WHERE id = $1", [id]); await db.query('DELETE FROM cache_ongkir'); app.locals.ongkirClient = createOngkirClient(mockConfig); network.mockClear(); });
afterAll(async () => { network.mockRestore(); await db?.end(); });
const setResi = (body) => request(app).post(`/api/v1/pesanan/${id}/resi`).set('Cookie', cookie).send(body);
const lacak = () => request(app).get(`/api/v1/pesanan/${id}/lacak`).set('Cookie', cookie);
const shipped = () => db.query("UPDATE pesanan SET status_kirim = 'dikirim' WHERE id = $1", [id]);

it('accepts valid resi only for shipped orders', async () => {
  expect((await setResi({ kurir: 'jne', resi: 'JNE123' })).status).toBe(409);
  await shipped();
  expect((await setResi({ kurir: 'lain', resi: 'JNE123' })).status).toBe(400);
  expect((await setResi({ kurir: 'jne', resi: '' })).status).toBe(400);
  expect((await setResi({ kurir: 'jne', resi: 'JNE123' })).status).toBe(200);
  expect((await request(app).get(`/api/v1/pesanan/${id}`).set('Cookie', cookie)).body.data).toMatchObject({ kurirKode: 'jne', resi: 'JNE123' });
});

it('caches tracking for three hours and keeps old tracking on provider failure', async () => {
  await shipped();
  expect((await setResi({ kurir: 'jne', resi: 'JNE123' })).status).toBe(200);
  const tracking = vi.spyOn(app.locals.ongkirClient, 'lacak');
  const first = await lacak();
  expect(first.status).toBe(200);
  const cached = await db.query("SELECT hasil FROM cache_ongkir WHERE kunci = $1", [JSON.stringify(['lacak', 'jne', 'JNE123'])]);
  expect(cached.rows[0].hasil.status).toBe('dalam_perjalanan');
  expect(first.body.data).toMatchObject({ kurir: 'jne', resi: 'JNE123', status: 'dalam_perjalanan', terkirim: false, cache: false, riwayat: expect.any(Array) });
  expect((await lacak()).body.data.cache).toBe(true);
  expect(tracking).toHaveBeenCalledTimes(1);
  await db.query("UPDATE pesanan SET lacak_waktu = now() - interval '4 hours' WHERE id = $1", [id]);
  await db.query("UPDATE cache_ongkir SET waktu = now() - interval '4 hours'");
  app.locals.ongkirClient = createOngkirClient({ ...mockConfig, ongkirMockSkenario: 'resi-salah' });
  const failed = await lacak();
  expect(failed.status).toBe(502);
  expect(failed.body.error.message).toMatch(/resi tidak ditemukan/i);
  const stored = await db.query('SELECT lacak_terakhir FROM pesanan WHERE id = $1', [id]);
  expect(stored.rows[0].lacak_terakhir.status).toBe('dalam_perjalanan');
  expect(network).not.toHaveBeenCalled();
});

it('never rechecks delivered packages and clears tracking for a new resi', async () => {
  await shipped();
  await setResi({ kurir: 'jne', resi: 'JNE123' });
  await db.query("UPDATE pesanan SET lacak_terakhir = $2, lacak_waktu = now() - interval '10 days' WHERE id = $1", [id, JSON.stringify({ kurir: 'jne', resi: 'JNE123', status: 'terkirim', terkirim: true, riwayat: [] })]);
  const tracking = vi.spyOn(app.locals.ongkirClient, 'lacak');
  expect((await lacak()).body.data).toMatchObject({ status: 'terkirim', cache: true });
  expect(tracking).not.toHaveBeenCalled();
  await setResi({ kurir: 'jnt', resi: 'JNT456' });
  expect((await lacak()).body.data).toMatchObject({ resi: 'JNT456', cache: false });
  expect(tracking).toHaveBeenCalledTimes(1);
});
