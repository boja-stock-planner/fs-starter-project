import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { resetTestDatabase } from '../test/dbTestSetup.js';
import { seedDemo, seedDemoExamples } from './seedDemo.js';

const seedDir = fileURLToPath(new URL('../../ds/output/sintetis/seed_web', import.meta.url));
const REPEATED_SEED_TIMEOUT_MS = 30000;
let db;
beforeAll(async () => {
  db = await resetTestDatabase();
  await seedDemo(db, seedDir);
});
afterAll(async () => {
  await db?.end();
});

describe('seed demo', () => {
  it('adds repeatable demo orders and production in several states', async () => {
    await seedDemo(db, seedDir);
    await seedDemoExamples(db);
    const orders = await db.query("SELECT status_kirim, status_bayar FROM pesanan WHERE no LIKE 'DEMO-%' ORDER BY no");
    expect(orders.rows).toEqual([
      { status_kirim: 'baru', status_bayar: 'belum' },
      { status_kirim: 'dikirim', status_bayar: 'sebagian' },
    ]);
    const production = await db.query("SELECT status FROM produksi WHERE kode LIKE 'PR-DEMO-%' ORDER BY status");
    expect(production.rows.map((row) => row.status).sort()).toEqual(['dibuat', 'direncanakan', 'selesai']);
    await seedDemo(db, seedDir);
    await seedDemoExamples(db);
    const repeat = await db.query("SELECT count(*)::int AS jumlah FROM pesanan WHERE no LIKE 'DEMO-%'");
    expect(repeat.rows[0].jumlah).toBe(2);
    await seedDemo(db, seedDir);
  }, REPEATED_SEED_TIMEOUT_MS);
  it('loads the expected row counts', async () => {
    for (const [table, count] of Object.entries({
      produk: 23,
      pemesan: 12,
      bahan: 22,
      resep_bahan: 72,
      pesanan: 238,
      pesanan_baris: 2413,
      pembayaran: 237,
      pengaturan: 12,
      forecast: 13,
    })) {
      const { rows } = await db.query(`SELECT count(*)::int AS jumlah FROM ${table}`);
      expect(rows[0].jumlah, table).toBe(count);
    }
  });

  it('preserves text codes and JSON values', async () => {
    const { rows: pemesan } = await db.query('SELECT kode FROM pemesan ORDER BY kode LIMIT 1');
    const { rows: pengaturan } = await db.query(
      "SELECT kunci, nilai FROM pengaturan WHERE kunci IN ('hariKerja', 'gilingKgPerHari', 'asalOngkirId')",
    );
    expect(pemesan[0].kode).toBe('0001');
    expect(Object.fromEntries(pengaturan.map(({ kunci, nilai }) => [kunci, nilai]))).toEqual({
      hariKerja: [1, 2, 3, 4, 5, 6],
      gilingKgPerHari: 30,
      asalOngkirId: null,
    });
    const { rows: produksi } = await db.query(
      'SELECT count(*)::int AS jumlah FROM produksi_baris WHERE jadi IS NOT NULL',
    );
    expect(produksi[0].jumlah).toBe(0);
  });

  it('rolls back the seed when a scenario fails', async () => {
    await db.query("UPDATE produk SET nama = 'Sebelum skenario' WHERE id = 'AL'");
    await expect(seedDemo(db, seedDir, async () => { throw new Error('Skenario gagal'); })).rejects.toThrow('Skenario gagal');
    const { rows } = await db.query("SELECT nama FROM produk WHERE id = 'AL'");
    expect(rows[0].nama).toBe('Sebelum skenario');
  });

  it('can be run twice without duplicating rows', async () => {
    await db.query("INSERT INTO permintaan_idempoten (akun_id, kunci, endpoint, respons, waktu) VALUES ('admin', 'uji-seed', '/pesanan', '{}'::jsonb, now())");
    await seedDemo(db, seedDir);
    const { rows } = await db.query('SELECT count(*)::int AS jumlah FROM pesanan_baris');
    expect(rows[0].jumlah).toBe(2413);
    const idempotency = await db.query('SELECT count(*)::int AS jumlah FROM permintaan_idempoten');
    expect(idempotency.rows[0].jumlah).toBe(0);
  });
});
