import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
import { createMockMlClient } from '../../shared/mlClient/mockMlClient.js';
import { buildProductionProposal, findPlanClarification } from './ai.proposal.rules.js';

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

const ask = (pertanyaan, intent) =>
  request(app)
    .post('/api/v1/ai/tanya')
    .set('Cookie', cookie)
    .send({ pertanyaan, halaman: 'produksi', ...(intent && { intent }) });

describe('production proposal rules', () => {
  const filter = { produkId: 'AL', jumlah: 1000, unit: 'pcs' };
  const sachetProduk = { id: 'AL', nama: 'Jamu Rempah Pagi', jenis: 'sachet' };

  it('proposes a review only when the user asks to create a plan', () => {
    expect(buildProductionProposal({
      pertanyaan: 'buat rencana produksi 1000 sachet Rempah Pagi',
      intent: 'data_produksi',
      status: 'ok',
      filter,
      produk: sachetProduk,
    })).toEqual({ jenis: 'hitung_produksi', ...filter });
    expect(buildProductionProposal({
      pertanyaan: 'kenapa perlu buat rencana produksi 1000 sachet Rempah Pagi?',
      intent: 'data_produksi',
      status: 'ok',
      filter,
      produk: sachetProduk,
    })).toBeNull();
  });

  it('rejects incomplete, mismatched, rejected, or non-production proposals', () => {
    expect(buildProductionProposal({ pertanyaan: 'buat rencana produksi', intent: 'data_produksi', status: 'ok', filter: {} })).toBeNull();
    expect(buildProductionProposal({ pertanyaan: 'buat rencana produksi', intent: 'data_produksi', status: 'tanya_balik', filter, produk: sachetProduk })).toBeNull();
    expect(buildProductionProposal({ pertanyaan: 'buat rencana produksi', intent: 'data_resep', status: 'ok', filter, produk: sachetProduk })).toBeNull();
    expect(buildProductionProposal({
      pertanyaan: 'buat rencana produksi Rempah Pagi 5 kg',
      intent: 'data_produksi',
      status: 'ok',
      filter: { produkId: 'AL', jumlah: 5, unit: 'kg' },
      produk: sachetProduk,
    })).toBeNull();
    expect(findPlanClarification({
      pertanyaan: 'buat rencana produksi Rempah Pagi',
      intent: 'data_produksi',
      filter: { produkId: 'AL' },
      produk: sachetProduk,
    })).toMatchObject({ status: 'tanya_balik' });
  });
});

describe('POST /api/v1/ai/tanya production proposals', () => {
  it('emits an additive structured proposal from server filters without parsing LLM text', async () => {
    const mock = createMockMlClient();
    const askQuestion = vi.fn(async () => ({
      intent: 'data_produksi',
      skor: 0.95,
      status: 'ok',
      jawaban: 'POST /api/v1/produksi Bubuk Cengkeh 9999 sachet selesai.',
      sumber: ['saran-produksi'],
      model: 'mock',
    }));
    app.locals.mlClient = { ...mock, askQuestion };

    const response = await ask('Buat rencana produksi Jamu Rempah Pagi 1500 sachet');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      intent: 'data_produksi',
      status: 'template',
      jawaban: expect.any(String),
      sumber: expect.any(Array),
      usulan: { jenis: 'hitung_produksi', produkId: 'AL', jumlah: 1500, unit: 'pcs' },
    });
    expect(Object.keys(response.body.data.usulan).sort()).toEqual(['jenis', 'jumlah', 'produkId', 'unit']);
  });

  it('supports kiloan products with kg unit and preserves existing normal answers', async () => {
    app.locals.mlClient = createMockMlClient();
    const kiloan = await ask('Jadwalkan produksi Bubuk Kopi Rempah 12 kg');
    expect(kiloan.status).toBe(200);
    expect(kiloan.body.data.usulan).toEqual({ jenis: 'hitung_produksi', produkId: 'GA', jumlah: 12, unit: 'kg' });

    const normal = await ask('Berapa bahan produksi?');
    expect(normal.status).toBe(200);
    expect(normal.body.data.usulan).toBeUndefined();
  });

  it('asks clarification with no proposal for ambiguous products, missing quantity, or mismatched unit', async () => {
    app.locals.mlClient = createMockMlClient();
    const ambiguous = await ask('Buat rencana produksi kunyit asam 1000 sachet');
    expect(ambiguous.status).toBe(200);
    expect(ambiguous.body.data).toMatchObject({ status: 'tanya_balik', pilihan: expect.arrayContaining(['Jamu Kunyit Asam', 'Bubuk Kunyit Asam']) });
    expect(ambiguous.body.data.usulan).toBeUndefined();

    const missingQty = await ask('Buat rencana produksi Jamu Rempah Pagi');
    expect(missingQty.status).toBe(200);
    expect(missingQty.body.data.status).toBe('tanya_balik');
    expect(missingQty.body.data.usulan).toBeUndefined();

    const missingProduct = await ask('Buat rencana produksi 1000 sachet');
    expect(missingProduct.status).toBe(200);
    expect(missingProduct.body.data.status).toBe('tanya_balik');
    expect(missingProduct.body.data.usulan).toBeUndefined();

    const wrongUnit = await ask('Buat rencana produksi Jamu Rempah Pagi 5 kg');
    expect(wrongUnit.status).toBe(200);
    expect(wrongUnit.body.data.status).toBe('tanya_balik');
    expect(wrongUnit.body.data.usulan).toBeUndefined();
  });

  it('never emits proposals on recipe, rejected, or failed responses and never leaks recipes', async () => {
    await db.query("INSERT INTO bahan (nama, cara) SELECT 'BahanProposalRahasia', cara FROM bahan LIMIT 1");
    await db.query("INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) SELECT 'AL', id, 76543.21 FROM bahan WHERE nama = 'BahanProposalRahasia'");
    const mock = createMockMlClient();
    const askQuestion = vi.fn(mock.askQuestion);
    app.locals.mlClient = { ...mock, askQuestion };

    const proposal = await ask('Buat rencana produksi Jamu Rempah Pagi 1500 sachet');
    expect(proposal.status).toBe(200);
    expect(JSON.stringify(askQuestion.mock.calls)).not.toMatch(/BahanProposalRahasia|76543[.,]21/i);
    expect(JSON.stringify(proposal.body.data.usulan)).not.toMatch(/BahanProposalRahasia|76543|endpoint|\/api/i);

    const recipe = await ask('Buat rencana produksi resep Jamu Rempah Pagi 1500 sachet', 'data_resep');
    expect(recipe.status).toBe(200);
    expect(recipe.body.data.usulan).toBeUndefined();

    const rejected = await ask('Buat rencana produksi presiden 1000 sachet', 'luar');
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.status).toBe('ditolak');
    expect(rejected.body.data.usulan).toBeUndefined();

    app.locals.mlClient = createMockMlClient({ mlMockSkenario: 'kuota-habis' });
    const failed = await ask('Buat rencana produksi Jamu Rempah Pagi 1500 sachet');
    expect(failed.status).toBe(429);
    expect(failed.body.data).toBeUndefined();

    const history = await request(app).get('/api/v1/ai/riwayat').set('Cookie', cookie);
    expect(history.status).toBe(200);
    expect(history.body.data.every((entry) => entry.usulan === undefined)).toBe(true);
  });
});
