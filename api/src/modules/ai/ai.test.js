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
const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db, mlClient: createMockMlClient() });
  cookie = (
    await request(app)
      .post('/api/v1/auth/masuk')
      .send({ username: 'admin', password: 'sandi' })
  ).headers['set-cookie'][0];
});
beforeEach(async () => seedDemo(db, seedDir));
afterAll(async () => { await db?.end(); });
const ask = (pertanyaan) =>
  request(app)
    .post('/api/v1/ai/tanya')
    .set('Cookie', cookie)
    .send({ pertanyaan, halaman: 'beranda' });
describe('ai', () => {
  it('classifies and answers, stores the session actor, and excludes recipes', async () => {
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    const response = await ask('Berapa bahan produksi?');
    expect(response.status).toBe(200);
    expect(askQuestion).toHaveBeenCalledOnce();
    expect(JSON.stringify(askQuestion.mock.calls[0][0].konteks)).not.toMatch(/resep_bahan|takaran/i);
    const { rows } = await db.query('SELECT status, oleh FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
    expect(rows[0]).toMatchObject({ status: 'template', oleh: 'admin' });
  });
  it('records quota failures without changing existing app data', async () => {
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'kuota-habis' });
    const response = await ask('Berapa bahan produksi?');
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('AI_QUOTA');
    const { rows } = await db.query('SELECT status FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
    expect(rows[0].status).toBe('gagal');
  });
  it('records timeout and rejects out-of-context questions politely', async () => {
    app.locals.mlClient = createMockMlClient({
      mlMockSkenario: 'lambat',
      mlTimeoutMs: 1,
    });
    const timeout = await ask('Berapa bahan produksi?');
    expect(timeout.status).toBe(504);
    expect(timeout.body.error.code).toBe('AI_TIMEOUT');
    const history = await db.query(
      'SELECT status FROM ai_riwayat ORDER BY waktu DESC LIMIT 1',
    );
    expect(history.rows[0].status).toBe('gagal');
    app.locals.mlClient = createMockMlClient();
    expect((await ask('Siapa presiden Indonesia?')).body.data.status).toBe(
      'ditolak',
    );
  });
  it('blocks requests over the per-minute limit and records the rejection', async () => {
    const fresh = createApp({ config, db, mlClient: createMockMlClient() });
    const session = (
      await request(fresh)
        .post('/api/v1/auth/masuk')
        .send({ username: 'admin', password: 'sandi' })
    ).headers['set-cookie'][0];
    for (let index = 0; index < 20; index += 1)
      expect(
        (
          await request(fresh)
            .post('/api/v1/ai/tanya')
            .set('Cookie', session)
            .send({ pertanyaan: 'Resep rendang dong', halaman: 'beranda' })
        ).status,
      ).toBe(200);
    const limited = await request(fresh)
      .post('/api/v1/ai/tanya')
      .set('Cookie', session)
      .send({ pertanyaan: 'Resep rendang dong', halaman: 'beranda' });
    expect(limited.status).toBe(429);
    expect(
      (
        await db.query(
          'SELECT status FROM ai_riwayat ORDER BY waktu DESC LIMIT 1',
        )
      ).rows[0].status,
    ).toBe('gagal');
  });
  it('sends only the selected intent context and stores detected filters without recipe contents', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'BahanRahasiaUnik', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT (SELECT id FROM produk LIMIT 1), id, 98765.4321 FROM bahan WHERE nama = 'BahanRahasiaUnik'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    const response = await ask('Omzet bulan lalu untuk Kedai Purnama?');
    expect(response.status).toBe(200);
    expect(response.body.data.jawaban).toContain('Kedai Purnama');
    const payload = askQuestion.mock.calls[0][0];
    expect(Object.keys(payload.konteks).sort()).toEqual(['pesanan', 'ringkasan']);
    expect(JSON.stringify(payload)).not.toContain('BahanRahasiaUnik');
    expect(JSON.stringify(payload)).not.toContain('98765.4321');
    const history = await db.query('SELECT filter FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
    expect(history.rows[0].filter).toMatchObject({ dari: expect.any(String), sampai: expect.any(String), periodeLabel: 'bulan lalu', pemesanId: expect.any(String) });
  });
  it.each([
    ['data_produksi', 'Berapa bahan produksi?', ['pengaturan', 'saran']],
    ['data_perkiraan', 'Bagaimana perkiraan?', ['faktor', 'perkiraan', 'polaPemesan']],
    ['data_bisnis', 'Berapa omzet?', ['pesanan', 'ringkasan']],
  ])('keeps recipes out of the %s payload', async (intent, pertanyaan, fields) => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT (SELECT id FROM produk LIMIT 1), id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, classifyQuestion: async () => ({ intent, skor: 0.9 }), askQuestion };
    expect((await ask(pertanyaan)).status).toBe(200);
    const payload = askQuestion.mock.calls[0][0];
    expect(Object.keys(payload.konteks).sort()).toEqual(fields);
    expect(JSON.stringify(payload)).not.toContain('RahasiaBahanUnik');
    expect(JSON.stringify(payload)).not.toContain('87654.321');
  });
  it('asks which product when a short name matches more than one product', async () => {
    await db.query("INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ('ZZ', 'Bubuk Kunyit Asam', 'kiloan', 1000, true)");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    const response = await ask('Bagaimana perkiraan kunyit asam?');
    expect(response.body.data).toMatchObject({ status: 'tanya_balik', pilihan: expect.arrayContaining(['Jamu Kunyit Asam', 'Bubuk Kunyit Asam']) });
    expect(askQuestion).not.toHaveBeenCalled();
  });
  it('provides the same customer ordering pattern fields as the report', async () => {
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    expect((await ask('Bagaimana perkiraan Kedai Purnama?')).status).toBe(200);
    const [pola] = askQuestion.mock.calls[0][0].konteks.polaPemesan;
    expect(pola).toMatchObject({ nama: 'Kedai Purnama', jumlahNota: expect.any(Number), riwayat: expect.any(Array), pola: expect.any(String) });
  });
  it('does not present the latest forecast as if it covered a different month', async () => {
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    expect((await ask('Bagaimana perkiraan Maret 2025?')).status).toBe(200);
    expect(askQuestion.mock.calls[0][0].konteks.perkiraan).toEqual([]);
  });
  it('recognizes a product alias stored in the database', async () => {
    await db.query("UPDATE produk SET alias = 'rempah unggulan' WHERE id = 'AL'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    expect((await ask('Bagaimana perkiraan rempah unggulan?')).status).toBe(200);
    const history = await db.query('SELECT filter FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
    expect(history.rows[0].filter.produkId).toBe('AL');
    expect(askQuestion.mock.calls[0][0].konteks.perkiraan.every((entry) => entry.produkId === 'AL')).toBe(true);
  });
  it('includes production totals for a requested product and quantity without recipe details', async () => {
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    expect((await ask('Produksi Jamu Rempah Pagi 1500 sachet butuh berapa?')).status).toBe(200);
    expect(askQuestion.mock.calls[0][0].konteks.hitung).toMatchObject({ totalSachet: 1500, bubukKg: expect.any(Number), mentahKg: expect.any(Number) });
    expect(JSON.stringify(askQuestion.mock.calls[0][0].konteks.hitung)).not.toMatch(/nama|resep|takaran/i);
  });
  it('redacts ingredient names even when they also occur in product context', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'Jamu Rempah Pagi', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'Jamu Rempah Pagi'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    expect((await ask('Berapa bahan produksi?')).status).toBe(200);
    expect(JSON.stringify(askQuestion.mock.calls)).not.toContain('Jamu Rempah Pagi');
  });
  it('does not send recipe ingredient names or quantities in the question to ML', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT (SELECT id FROM produk LIMIT 1), id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
    const mock = createMockMlClient();
    const classifyQuestion = vi.fn(mock.classifyQuestion);
    const extractEntities = vi.fn(mock.extractEntities);
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, classifyQuestion, extractEntities, askQuestion };
    expect((await ask('Berapa bahan produksi RahasiaBahanUnik 87654.321?')).status).toBe(200);
    expect(JSON.stringify([classifyQuestion.mock.calls, extractEntities.mock.calls, askQuestion.mock.calls])).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  });
  it('rejects overly long questions', async () => {
    expect((await ask('x'.repeat(501))).status).toBe(400);
  });
});
