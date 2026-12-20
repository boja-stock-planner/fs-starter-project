import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { createMockMlClient } from '../../shared/mlClient/mockMlClient.js';

const seedDir = fileURLToPath(new URL('../../../../ds/output/sintetis/seed_web', import.meta.url));
const config = { adminUsername: 'admin', jwtSecret: 'test-secret-with-at-least-32-characters', sessionVersion: 1, sessionTtlDays: 7, demoMode: false, isProduction: false };
let db, app, cookie;

beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db, mlClient: createMockMlClient() });
  cookie = (await request(app).post('/api/v1/auth/masuk').send({ username: 'admin', password: 'sandi' })).headers['set-cookie'][0];
});
beforeEach(async () => seedDemo(db, seedDir));
afterAll(async () => { await db?.end(); });

const ask = (pertanyaan, intent) => request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan, halaman: 'beranda', ...(intent && { intent }) });

it('records AI_ERROR failures with status 502 without changing app data', async () => {
  app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'ai-gagal' });
  const response = await ask('Berapa bahan produksi?');
  expect(response.status).toBe(502);
  expect(response.body.error.code).toBe('AI_ERROR');
  const { rows } = await db.query('SELECT status FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
  expect(rows[0].status).toBe('gagal');
});

it('forwards classify skor to askQuestion and omits it when intent is supplied directly', async () => {
  const mock = createMockMlClient();
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, classifyQuestion: async () => ({ intent: 'data_produksi', skor: 0.88, aksi: 'jawab', pilihan: [] }), askQuestion };
  const classified = await ask('Berapa bahan produksi?');
  expect(classified.status).toBe(200);
  expect(askQuestion.mock.calls[0][0].skor).toBe(0.88);
  expect(classified.body.data.templateGuard).toBe(false);
  askQuestion.mockClear();
  const direct = await ask('Berapa bahan produksi?', 'data_produksi');
  expect(direct.status).toBe(200);
  expect(askQuestion.mock.calls[0][0]).not.toHaveProperty('skor');
});

it('skips extractEntities for cara_sop and sends empty context', async () => {
  const mock = createMockMlClient();
  const extractEntities = vi.fn(mock.extractEntities);
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, extractEntities, askQuestion };
  expect((await ask('Gimana cara koreksi nota?')).status).toBe(200);
  expect(extractEntities).not.toHaveBeenCalled();
  expect(askQuestion.mock.calls[0][0].konteks).toEqual({});
});
