import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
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
const seedDir = fileURLToPath(
  new URL('../../../../ds/output/sintetis/seed_web', import.meta.url),
);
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
afterAll(async () => {
  await db?.end();
});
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
    expect(JSON.stringify(askQuestion.mock.calls[0][0].konteks)).not.toMatch(
      /resep_bahan|takaran/i,
    );
    const { rows } = await db.query(
      'SELECT status, oleh FROM ai_riwayat ORDER BY waktu DESC LIMIT 1',
    );
    expect(rows[0]).toMatchObject({ status: 'template', oleh: 'admin' });
  });
  it('records quota failures without changing existing app data', async () => {
    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'kuota-habis' });
    const response = await ask('Berapa bahan produksi?');
    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('AI_QUOTA');
    const { rows } = await db.query(
      'SELECT status FROM ai_riwayat ORDER BY waktu DESC LIMIT 1',
    );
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
  it('rejects overly long questions', async () => {
    expect((await ask('x'.repeat(501))).status).toBe(400);
  });
});
