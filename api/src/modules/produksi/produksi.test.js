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
  it('menyediakan kalender bulan lengkap dan menolak bulan tidak valid', async () => {
    const response = await request(app).get('/api/v1/produksi/kalender?bulan=2026-12').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ bulan: '2026-12', produksi: expect.any(Array), pesanan: expect.any(Array), prediksi: expect.any(Array), saran: expect.any(Array), hariKerja: expect.any(Array), libur: expect.any(Array) });
    const jumlah = await db.query("SELECT count(*)::int AS jumlah FROM pesanan WHERE status_kirim <> 'batal' AND tanggal >= '2026-12-01' AND tanggal < '2027-01-01'");
    expect(response.body.data.pesanan).toHaveLength(jumlah.rows[0].jumlah);
    expect((await request(app).get('/api/v1/produksi/kalender?bulan=2026-13').set('Cookie', cookie)).status).toBe(400);
    expect((await request(app).get('/api/v1/produksi/kalender?bulan=2026-12')).status).toBe(401);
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

  it('mulai dan selesai menambah stok serta mengurangi saran selama proses', async () => {
    const hitung = await db.query("INSERT INTO hitung_rak (waktu, oleh) VALUES (now(), 'admin') RETURNING id");
    await db.query("INSERT INTO hitung_rak_baris (hitung_rak_id, produk_id, catatan_sistem, hitungan) VALUES ($1, 'SA', 100, 100)", [hitung.rows[0].id]);
    await db.query("UPDATE forecast SET perkiraan = 100000 WHERE produk_id = 'SA' AND run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1)");
    const saran = async () => (await request(app).get('/api/v1/saran-produksi').set('Cookie', cookie)).body.data.produk.find((row) => row.produkId === 'SA');
    const awal = await saran();
    const dibuat = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'siklus-produksi').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }] });
    expect(dibuat.status).toBe(201);
    const id = dibuat.body.data.id;
    const setelahRencana = await saran();
    expect(setelahRencana.dalamProses - awal.dalamProses).toBe(1500);
    expect(awal.perlu - setelahRencana.perlu).toBe(1500);
    const mulai = () => request(app).post(`/api/v1/produksi/${id}/mulai`).set('Cookie', cookie).send({});
    expect((await mulai()).status).toBe(200);
    expect((await mulai()).status).toBe(409);
    const selesai = (jadi) => request(app).post(`/api/v1/produksi/${id}/selesai`).set('Cookie', cookie).send({ jadi });
    expect((await selesai([{ produkId: 'SA', jadi: 1400 }])).status).toBe(400);
    const response = await selesai([{ produkId: 'SA', jadi: 1400, alasan: 'Kemasan rusak' }]);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ status: 'selesai', tambahGudang: { 'SA': 1400 } });
    expect((await db.query("SELECT isi FROM v_isi_gudang WHERE produk_id = 'SA'")).rows[0].isi).toBe(1500);
    expect((await saran()).dalamProses).toBe(awal.dalamProses);
    expect((await selesai([{ produkId: 'SA', jadi: 1400, alasan: 'Kemasan rusak' }])).status).toBe(409);
  });
  it('mencatat pembatalan produksi dan catatan operasional', async () => {
    const dibuat = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'produksi-batal').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 500 }] });
    const id = dibuat.body.data.id;
    const catatan = await request(app).post(`/api/v1/produksi/${id}/catatan`).set('Cookie', cookie).send({ teks: 'Hasil giling kurang halus' });
    expect(catatan.status).toBe(201);
    expect((await db.query('SELECT teks FROM produksi_catatan WHERE produksi_id = $1', [id])).rows[0].teks).toBe('Hasil giling kurang halus');
    expect((await request(app).post(`/api/v1/produksi/${id}/batal`).set('Cookie', cookie).send({})).status).toBe(400);
    expect((await request(app).post(`/api/v1/produksi/${id}/batal`).set('Cookie', cookie).send({ alasan: 'Dibatalkan' })).status).toBe(200);
    expect((await db.query("SELECT count(*)::int AS jumlah FROM catatan WHERE objek_id = $1 AND aksi = 'Produksi dibatalkan'", [id])).rows[0].jumlah).toBe(1);
    expect((await request(app).post(`/api/v1/produksi/${id}/mulai`).set('Cookie', cookie).send({})).status).toBe(409);
  });

  it('menolak penyelesaian produksi bersamaan yang kedua', async () => {
    const dibuat = await request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', 'selesai-paralel').send({ mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 500 }] });
    const id = dibuat.body.data.id;
    expect((await request(app).post(`/api/v1/produksi/${id}/mulai`).set('Cookie', cookie).send({})).status).toBe(200);
    const selesai = () => request(app).post(`/api/v1/produksi/${id}/selesai`).set('Cookie', cookie).send({ jadi: [{ produkId: 'SA', jadi: 500 }] });
    const responses = await Promise.all([selesai(), selesai()]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  });

  it('memvalidasi Idempotency-Key: replay payload sama, tolak payload berbeda, buat baru dengan kunci baru', async () => {
    const awal = { mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1000 }] };
    const beda = { mulai: '2026-12-22', baris: [{ produkId: 'SA', rencana: 1500 }] };
    const kirim = (kunci, body = awal) => request(app).post('/api/v1/produksi').set('Cookie', cookie).set('Idempotency-Key', kunci).send(body);
    const sebelum = (await db.query('SELECT count(*)::int AS jumlah FROM produksi')).rows[0].jumlah;

    const pertama = await kirim('idempoten-produksi-1');
    const ulang = await kirim('idempoten-produksi-1');
    const konflik = await kirim('idempoten-produksi-1', beda);
    const baru = await kirim('idempoten-produksi-2', awal);
    const tanpaKunci = await request(app).post('/api/v1/produksi').set('Cookie', cookie).send(awal);

    expect(pertama.status).toBe(201);
    expect(ulang.status).toBe(201);
    expect(ulang.body.data).toEqual(pertama.body.data);
    expect(konflik.status).toBe(409);
    expect(baru.status).toBe(201);
    expect(baru.body.data.id).not.toBe(pertama.body.data.id);
    expect(baru.body.data.kode).not.toBe(pertama.body.data.kode);
    expect(tanpaKunci.status).toBe(400);
    const sesudah = (await db.query('SELECT count(*)::int AS jumlah FROM produksi')).rows[0].jumlah;
    expect(sesudah - sebelum).toBe(2);
  });

});
