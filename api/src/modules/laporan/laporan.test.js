import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { parse } from 'csv-parse/sync';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { resetTestDatabase } from '../../../test/dbTestSetup.js';
import { seedDemo } from '../../../scripts/seedDemo.js';
import { createApp } from '../../app.js';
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
const monthlyPath = fileURLToPath(
  new URL(
    '../../../../../ds/output/sintetis/bulanan_per_racikan.csv',
    import.meta.url,
  ),
);
let db, app, cookie;
beforeAll(async () => {
  db = await resetTestDatabase();
  config.adminPasswordHash = await bcrypt.hash('sandi', 4);
  app = createApp({ config, db });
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
describe('laporan', () => {
  it('returns top products and production rhythm for the selected dates and kind', async () => {
    for (const jenis of ['sachet', 'kiloan']) {
      const filter = { dari: '2023-12-01', sampai: '2023-12-31', jenis };
      const expected = await db.query(`SELECT pr.id AS "produkId", pr.nama, sum(b.qty)::float AS qty, max(b.unit) AS unit FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id JOIN produk pr ON pr.id = b.produk_id WHERE p.status_kirim <> 'batal' AND p.tanggal BETWEEN $1 AND $2 AND pr.jenis = $3 GROUP BY pr.id ORDER BY qty DESC, pr.nama`, [filter.dari, filter.sampai, jenis]);
      const top = await request(app).get('/api/v1/laporan/produk-teratas').query(filter).set('Cookie', cookie);
      expect(top.status).toBe(200);
      expect(top.body.data).toEqual(expected.rows);
      const rhythm = await request(app).get('/api/v1/laporan/ritme-produksi').query(filter).set('Cookie', cookie);
      expect(rhythm.status).toBe(200);
      expect(rhythm.body.data.unit).toBe(jenis === 'sachet' ? 'pcs' : 'kg');
      expect(rhythm.body.data.total30Hari).toBeCloseTo(expected.rows.reduce((sum, row) => sum + row.qty, 0) * 30 / 31);
      expect(rhythm.body.data.pilihan).toHaveLength(4);
      const empty = await request(app).get('/api/v1/laporan/produk-teratas').query({ ...filter, dari: '2000-01-01', sampai: '2000-01-31' }).set('Cookie', cookie);
      expect(empty.body.data).toEqual([]);
    }
  });
  it('matches the synthetic monthly sachet totals and respects date and type filters', async () => {
    const reference = parse(readFileSync(monthlyPath, 'utf8'), {
      columns: true,
    });
    const expected = reference
      .filter((row) => row.bulan === '2023-12')
      .reduce((sum, row) => sum + Number(row.sachet), 0);
    const response = await request(app)
      .get('/api/v1/laporan/ringkasan')
      .query({ dari: '2023-12-01', sampai: '2023-12-31', jenis: 'sachet' })
      .set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.perBulan).toEqual([
      expect.objectContaining({ bulan: '2023-12', sachet: expected }),
    ]);
    const kilo = await request(app)
      .get('/api/v1/laporan/ringkasan')
      .query({ dari: '2023-12-01', sampai: '2023-12-31', jenis: 'kiloan' })
      .set('Cookie', cookie);
    expect(kilo.body.data.perBulan[0].kg).toBe(
      reference
        .filter((row) => row.bulan === '2023-12')
        .reduce((sum, row) => sum + Number(row.kg), 0),
    );
  });
  it('matches every monthly total in the synthetic reference', async () => {
    const reference = parse(readFileSync(monthlyPath, 'utf8'), {
      columns: true,
    });
    for (const jenis of ['sachet', 'kiloan']) {
      const field = jenis === 'sachet' ? 'sachet' : 'kg';
      const expected = new Map();
      for (const row of reference)
        expected.set(
          row.bulan,
          (expected.get(row.bulan) ?? 0) + Number(row[field]),
        );
      const response = await request(app)
        .get('/api/v1/laporan/ringkasan')
        .query({ jenis })
        .set('Cookie', cookie);
      const actual = new Map(
        response.body.data.perBulan.map((row) => [row.bulan, row[field]]),
      );
      for (const [bulan, total] of expected)
        expect(actual.get(bulan) ?? 0).toBeCloseTo(total, 5);
    }
  });
  it('returns order gaps and an explicit state when history is insufficient', async () => {
    const response = await request(app)
      .get('/api/v1/laporan/pola-pemesan')
      .set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.data.some((row) => row.jumlahNota > 1)).toBe(true);
    await db.query('DELETE FROM pembayaran');
    await db.query('DELETE FROM pesanan_baris');
    await db.query('DELETE FROM pesanan');
    const empty = await request(app)
      .get('/api/v1/laporan/pola-pemesan')
      .set('Cookie', cookie);
    expect(empty.body.data.every((row) => row.pola === 'belum_ada')).toBe(true);
  });
});
