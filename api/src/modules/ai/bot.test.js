import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { createMockMlClient } from '../../shared/mlClient/mockMlClient.js';

const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
const botKey = 'bot-secret-for-test-only-1234567890';
const chatId = '-123456789';
let db, app;

beforeAll(async () => {
  db = await resetTestDatabase();
  const config = {
    nodeEnv: 'test',
    adminUsername: 'admin',
    adminPasswordHash: await bcrypt.hash('sandi', 4),
    jwtSecret: 'x'.repeat(32),
    sessionVersion: 1,
    sessionTtlDays: 7,
    botInternalKey: botKey,
  };
  app = createApp({ db, mlClient: createMockMlClient(), config });
});
beforeEach(async () => seedDemo(db, seedDir));
afterAll(async () => { await db?.end(); });

const withBot = (req) => req.set('X-Bot-Key', botKey).set('X-Telegram-Chat-Id', chatId);

describe('bot endpoints', () => {
  it('requires valid X-Bot-Key and numeric X-Telegram-Chat-Id', async () => {
    expect((await request(app).get('/api/v1/bot/ringkas')).status).toBe(401);
    expect((await request(app).post('/api/v1/bot/tanya').send({ pertanyaan: 'Omzet?' })).status).toBe(401);
    expect((await request(app).get('/api/v1/bot/ringkas').set('X-Bot-Key', 'wrong').set('X-Telegram-Chat-Id', chatId)).status).toBe(401);
    expect((await request(app).get('/api/v1/bot/ringkas').set('X-Bot-Key', botKey).set('X-Telegram-Chat-Id', 'bukan-angka')).status).toBe(401);
  });

  it('returns a morning summary without recipe secrets and handles uncounted stock', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanBot', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 98765.4321 FROM bahan WHERE nama = 'RahasiaBahanBot'");
    const summary = await withBot(request(app).get('/api/v1/bot/ringkas'));
    expect(summary.status).toBe(200);
    expect(summary.body.data).toMatchObject({
      tanggal: expect.any(String),
      ringkasan: expect.any(String),
      perluDibuat: expect.any(Array),
    });
    expect(summary.body.data.ringkasan.length).toBeGreaterThan(0);
    expect(JSON.stringify(summary.body)).not.toMatch(/RahasiaBahanBot|98765[.,]4321/i);
    await db.query('DELETE FROM hitung_rak_baris');
    await db.query('DELETE FROM hitung_rak');
    const uncounted = await withBot(request(app).get('/api/v1/bot/ringkas'));
    expect(uncounted.status).toBe(200);
    expect(uncounted.body.data.ringkasan).toMatch(/hitung isi gudang/i);
  });

  it('answers questions, records telegram actor and page, validates body, and blocks bot writes', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanBot', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 98765.4321 FROM bahan WHERE nama = 'RahasiaBahanBot'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };
    const answered = await withBot(request(app).post('/api/v1/bot/tanya').send({ pertanyaan: 'Berapa bahan produksi RahasiaBahanBot 98765.4321?' }));
    expect(answered.status).toBe(200);
    expect(answered.body.data).toMatchObject({ id: expect.any(String), jawaban: expect.any(String), status: expect.any(String) });
    expect(JSON.stringify(askQuestion.mock.calls)).not.toMatch(/RahasiaBahanBot|98765[.,]4321/i);
    const history = await db.query('SELECT oleh, halaman, pertanyaan FROM ai_riwayat WHERE id = $1', [answered.body.data.id]);
    expect(history.rows[0]).toMatchObject({ oleh: `telegram:${chatId}`, halaman: 'telegram' });
    expect(history.rows[0].pertanyaan).not.toMatch(/RahasiaBahanBot|98765[.,]4321/i);
    expect((await withBot(request(app).post('/api/v1/bot/tanya').send({ pertanyaan: '' }))).status).toBe(400);
    expect((await withBot(request(app).patch('/api/v1/pengaturan').send({}))).status).toBe(403);
    app.locals.mlClient = mock;
  });

  it('applies the per-minute rate limit to /bot/tanya', async () => {
    const fresh = createApp({ db, mlClient: createMockMlClient(), config: { nodeEnv: 'test', jwtSecret: 'x'.repeat(32), sessionVersion: 1, botInternalKey: botKey } });
    for (let index = 0; index < 20; index += 1) {
      expect((await withBot(request(fresh).post('/api/v1/bot/tanya').send({ pertanyaan: 'Resep rendang dong' }))).status).toBe(200);
    }
    expect((await withBot(request(fresh).post('/api/v1/bot/tanya').send({ pertanyaan: 'Resep rendang dong' }))).status).toBe(429);
  });
});
