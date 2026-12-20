import { afterAll, beforeAll, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../test/dbTestSetup.js';
import { createApp } from '../app.js';
import { createMockMlClient } from './mlClient/mockMlClient.js';
import { loadConfig } from '../config.js';

let db, app;
const botKey = 'bot-secret-for-test-only-1234567890';
const chat = '-123456789';
beforeAll(async () => {
  db = await resetTestDatabase();
  app = createApp({ db, mlClient: createMockMlClient(), config: { nodeEnv: 'test', adminUsername: 'admin', adminPasswordHash: await bcrypt.hash('sandi', 4), jwtSecret: 'x'.repeat(32), sessionVersion: 1, sessionTtlDays: 7, botInternalKey: botKey } });
});
afterAll(async () => { await db?.end(); });
const ask = () => request(app).post('/api/v1/ai/tanya').send({ pertanyaan: 'Resep rendang dong', halaman: 'beranda' });
const bot = (call) => call.set('X-Bot-Key', botKey).set('X-Telegram-Chat-Id', chat);
it('requires a valid bot key and numeric chat ID', async () => {
  expect((await ask()).status).toBe(401);
  expect((await ask().set('X-Bot-Key', 'wrong').set('X-Telegram-Chat-Id', chat)).status).toBe(401);
  expect((await ask().set('X-Bot-Key', botKey)).status).toBe(401);
  expect((await ask().set('X-Bot-Key', botKey).set('X-Telegram-Chat-Id', 'admin')).status).toBe(401);
});
it('records Telegram identity from the header and grants only bot routes', async () => {
  const response = await bot(ask());
  expect(response.status).toBe(200);
  const history = await db.query('SELECT oleh FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
  expect(history.rows[0].oleh).toBe(`telegram:${chat}`);
  expect((await bot(request(app).get('/api/v1/saran-produksi'))).status).toBe(200);
  expect((await bot(request(app).patch('/api/v1/pengaturan').send({}))).status).toBe(403);
  expect((await bot(request(app).get('/api/v1/pengaturan'))).status).toBe(401);
});
it('keeps the AI rate limit for bot requests', async () => {
  const fresh = createApp({ db, mlClient: createMockMlClient(), config: { nodeEnv: 'test', jwtSecret: 'x'.repeat(32), sessionVersion: 1, botInternalKey: botKey } });
  for (let index = 0; index < 20; index += 1) {
    expect((await bot(request(fresh).post('/api/v1/ai/tanya').send({ pertanyaan: 'Resep rendang dong', halaman: 'beranda' }))).status).toBe(200);
  }
  expect((await bot(request(fresh).post('/api/v1/ai/tanya').send({ pertanyaan: 'Resep rendang dong', halaman: 'beranda' }))).status).toBe(429);
});
it('accepts an empty optional key but rejects a short configured key', () => {
  const env = { DATABASE_URL: 'postgres://boja:boja@localhost:5433/boja_test', ADMIN_USERNAME: 'admin', ADMIN_PASSWORD_HASH: 'hash', JWT_SECRET: 'x'.repeat(32) };
  expect(loadConfig({ ...env, BOT_INTERNAL_KEY: '' }).botInternalKey).toBe('');
  expect(() => loadConfig({ ...env, BOT_INTERNAL_KEY: 'short' })).toThrow('BOT_INTERNAL_KEY');
  expect(loadConfig({ ...env, BOT_INTERNAL_KEY: botKey }).botInternalKey).toBe(botKey);
});
