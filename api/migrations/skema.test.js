import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resetTestDatabase } from '../test/dbTestSetup.js';

let db;
beforeAll(async () => {
  db = await resetTestDatabase();
});
afterAll(async () => {
  await db?.end();
});

describe('skema awal', () => {
  it('creates the required tables', async () => {
    const { rows } = await db.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const tables = rows.map((row) => row.tablename);
    expect(tables).toEqual(
      expect.arrayContaining([
        'pemesan',
        'produk',
        'bahan',
        'resep_bahan',
        'pesanan',
        'pesanan_baris',
        'pembayaran',
        'produksi',
        'produksi_baris',
        'hitung_rak',
        'hitung_rak_baris',
        'pengaturan',
        'forecast_run',
        'forecast',
        'unggahan',
        'catatan',
        'ai_riwayat',
      ]),
    );
    for (const table of ['kalender_kejadian', 'area_lokasi', 'cuaca_mingguan'])
      expect(tables).not.toContain(table);
  });

  it('accepts the seed forecast model', async () => {
    await expect(
      db.query("INSERT INTO forecast_run (model) VALUES ('mock')"),
    ).resolves.toBeDefined();
  });

  it('prevents updates and deletes of catatan', async () => {
    const { rows } = await db.query("INSERT INTO catatan (bagian) VALUES ('Uji') RETURNING id");
    await expect(
      db.query('UPDATE catatan SET bagian = $1 WHERE id = $2', ['Lain', rows[0].id]),
    ).rejects.toThrow('catatan bersifat append-only');
    await expect(db.query('DELETE FROM catatan WHERE id = $1', [rows[0].id])).rejects.toThrow(
      'catatan bersifat append-only',
    );
  });

  it.each([
    ["INSERT INTO produk (id, jenis) VALUES ('invalid', $1)", 'sachet'],
    ['INSERT INTO pesanan (status_kirim) VALUES ($1)', 'baru'],
    ['INSERT INTO pesanan (status_bayar) VALUES ($1)', 'belum'],
    ['INSERT INTO produksi (status) VALUES ($1)', 'direncanakan'],
    ['INSERT INTO ai_riwayat (status) VALUES ($1)', 'ok'],
    ['INSERT INTO pesanan_baris (unit) VALUES ($1)', 'pcs'],
  ])('rejects invalid enum values for %s', async (query, valid) => {
    await expect(db.query(query, ['liter'])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query(query, [valid])).resolves.toBeDefined();
  });
});
