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

it('does not log recipe contents when the ML client fails', async () => {
  const mock = createMockMlClient();
  app.locals.mlClient = { ...mock, askQuestion: async () => { throw new Error('RahasiaBahanUnik 87654.321'); } };
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Berapa bahan produksi?', halaman: 'beranda' });
    expect(response.status).toBe(500);
    expect(errors).toHaveBeenCalled();
    expect(JSON.stringify(errors.mock.calls)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/);
  } finally {
    errors.mockRestore();
  }
});

it('does not retain recipe content in conversation history or logs', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  app.locals.mlClient = createMockMlClient();
  const logs = vi.spyOn(console, 'log').mockImplementation(() => {});
  try {
    const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Berapa bahan produksi RahasiaBahanUnik 87654.321?', halaman: 'beranda' });
    expect(response.status).toBe(200);
    const history = await db.query('SELECT pertanyaan, jawaban, filter FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
    expect(JSON.stringify(history.rows)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
    expect(JSON.stringify(logs.mock.calls)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  } finally {
    logs.mockRestore();
  }
});

it('retains detected filters when the ML service reports quota exhaustion', async () => {
  app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'kuota-habis' });
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Omzet bulan lalu Kedai Purnama?', halaman: 'beranda' });
  expect(response.status).toBe(429);
  const history = await db.query('SELECT filter FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
  expect(history.rows[0].filter).toMatchObject({ pemesanId: expect.any(String), dari: expect.any(String), sampai: expect.any(String) });
});

it('states the default product filter for production questions', async () => {
  app.locals.mlClient = createMockMlClient();
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Berapa bahan produksi?', halaman: 'beranda' });
  expect(response.status).toBe(200);
  expect(response.body.data.jawaban).toContain('semua produk');
  expect(response.body.data.sumber).toContain('saran-produksi');
});

it('answers recipes locally without sending recipe contents to ML or history', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan WHERE cara <> 'kemasan' LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  const mock = createMockMlClient({ mlMockSkenario: 'resep' });
  const classifyQuestion = vi.fn(mock.classifyQuestion);
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, classifyQuestion, askQuestion };
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Resep Jamu Rempah Pagi RahasiaBahanUnik 87654.321?', halaman: 'beranda' });
  expect(response.status).toBe(200);
  expect(response.body.data).toMatchObject({ status: 'template', sumber: ['resep'] });
  expect(response.body.data.jawaban).toContain('RahasiaBahanUnik');
  expect(response.body.data.jawaban).toContain('87654.321');
  expect(askQuestion).not.toHaveBeenCalled();
  expect(JSON.stringify(classifyQuestion.mock.calls)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  const history = await db.query('SELECT pertanyaan, jawaban FROM ai_riwayat ORDER BY waktu DESC LIMIT 1');
  expect(JSON.stringify(history.rows)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
});

it('asks for an intent and routes the selected intent on the next request', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  const mock = createMockMlClient({ mlMockSkenario: 'ambigu' });
  const classifyQuestion = vi.fn(mock.classifyQuestion);
  const extractEntities = vi.fn(mock.extractEntities);
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, classifyQuestion, extractEntities, askQuestion };
  const pertanyaan = 'Bagaimana RahasiaBahanUnik 87654.321?';
  const first = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan, halaman: 'beranda' });
  expect(first.body.data).toMatchObject({ status: 'tanya_balik', pilihan: ['data_produksi', 'data_perkiraan'] });
  expect(extractEntities).not.toHaveBeenCalled();
  expect(askQuestion).not.toHaveBeenCalled();
  const second = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan, halaman: 'beranda', intent: 'data_perkiraan' });
  expect(second.status).toBe(200);
  expect(second.body.data.intent).toBe('data_perkiraan');
  expect(classifyQuestion).toHaveBeenCalledTimes(1);
  expect(extractEntities).toHaveBeenCalledOnce();
  expect(askQuestion).toHaveBeenCalledOnce();
  expect(JSON.stringify([classifyQuestion.mock.calls, extractEntities.mock.calls, askQuestion.mock.calls])).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  const history = await db.query('SELECT intent, status FROM ai_riwayat WHERE id IN ($1, $2) ORDER BY waktu', [first.body.data.id, second.body.data.id]);
  expect(history.rows).toHaveLength(2);
  expect(history.rows[0].status).toBe('tanya_balik');
  expect(history.rows[1].intent).toBe('data_perkiraan');
});

it('rejects a confident out-of-context intent without calling the answer model', async () => {
  const mock = createMockMlClient();
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, askQuestion };
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Siapa presiden Indonesia?', halaman: 'beranda' });
  expect(response.body.data.status).toBe('ditolak');
  expect(askQuestion).not.toHaveBeenCalled();
});

it('paginates history newest first and keeps recipe contents out of ML', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  const mock = createMockMlClient();
  const classifyQuestion = vi.fn(mock.classifyQuestion);
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, classifyQuestion, askQuestion };
  const first = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Produksi RahasiaBahanUnik 87654.321?', halaman: 'beranda' });
  const second = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Berapa omzet?', halaman: 'beranda' });
  const page = await request(app).get('/api/v1/ai/riwayat?page=1&limit=1').set('Cookie', cookie);
  expect(page.status).toBe(200);
  expect(page.body).toMatchObject({ data: [{ id: second.body.data.id }], meta: { page: 1, limit: 1 } });
  const next = await request(app).get('/api/v1/ai/riwayat?page=2&limit=1').set('Cookie', cookie);
  expect(next.body.data[0].id).toBe(first.body.data.id);
  expect(JSON.stringify([classifyQuestion.mock.calls, askQuestion.mock.calls, next.body])).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
});

it('does not retain recipe quantities as numeric history filters', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  const mock = createMockMlClient();
  const extractEntities = vi.fn(async () => ({ produkId: 'AL', pemesanId: null, area: null, periode: [], jumlah: [{ nilai: 87654.321, satuan: 'kg' }], ambigu: [] }));
  app.locals.mlClient = { ...mock, classifyQuestion: async () => ({ intent: 'data_produksi', skor: 0.9 }), extractEntities };
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Produksi Jamu Rempah Pagi 87654.321 kg?', halaman: 'beranda' });
  expect(response.status).toBe(200);
  expect(JSON.stringify(extractEntities.mock.calls)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  const history = await db.query('SELECT filter FROM ai_riwayat WHERE id = $1', [response.body.data.id]);
  expect(history.rows).toHaveLength(1);
  expect(history.rows[0].filter.unit).toBe('kg');
  expect(JSON.stringify(history.rows)).not.toContain('87654.321');
});

it('does not send a recipe quantity reproduced by production calculations to ML', async () => {
  await db.query("INSERT INTO bahan (nama, cara) SELECT 'RahasiaBahanUnik', cara FROM bahan LIMIT 1");
  await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 87654.321 FROM bahan WHERE nama = 'RahasiaBahanUnik'");
  const mock = createMockMlClient();
  const extractEntities = vi.fn(async () => ({ produkId: 'TA', pemesanId: null, area: null, periode: [], jumlah: [{ nilai: 87654.321, satuan: 'kg' }], ambigu: [] }));
  const askQuestion = vi.fn(mock.askQuestion);
  app.locals.mlClient = { ...mock, classifyQuestion: async () => ({ intent: 'data_produksi', skor: 0.9 }), extractEntities, askQuestion };
  const response = await request(app).post('/api/v1/ai/tanya').set('Cookie', cookie).send({ pertanyaan: 'Produksi Bubuk Kopi Rempah 87654.321 kg?', halaman: 'beranda' });
  expect(response.status).toBe(200);
  expect(JSON.stringify(extractEntities.mock.calls)).not.toMatch(/RahasiaBahanUnik|87654[.,]321/i);
  expect(askQuestion).toHaveBeenCalledOnce();
  expect(askQuestion.mock.calls[0][0].konteks.hitung).toBeDefined();
  expect(JSON.stringify(askQuestion.mock.calls)).not.toContain('87654.321');
});
