import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { seedDemo } from '../scripts/seedDemo.js';
import { resetTestDatabase } from '../test/dbTestSetup.js';

let db;
beforeAll(async () => {
  db = await resetTestDatabase();
  await seedDemo(db, fileURLToPath(new URL('../../ds/output/sintetis/seed_web', import.meta.url)));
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

  it('requires a product name', async () => {
    await expect(db.query("INSERT INTO produk (id) VALUES ('ZZ')")).rejects.toMatchObject({ code: '23502' });
  });

  it('stores insufficient forecast data with a status and empty numbers', async () => {
    const { rows } = await db.query("INSERT INTO forecast (run_id, produk_id, periode_mulai, status) SELECT id, 'FA', CURRENT_DATE, 'data_kurang' FROM forecast_run LIMIT 1 RETURNING perkiraan, bawah, atas, status");
    expect(rows[0]).toEqual({ perkiraan: null, bawah: null, atas: null, status: 'data_kurang' });
  });

  it('accepts the seed forecast model', async () => {
    await expect(
      db.query("UPDATE forecast_run SET model = 'mock'"),
    ).resolves.toBeDefined();
  });

  it('prevents updates and deletes of catatan', async () => {
    const { rows } = await db.query("SELECT id FROM catatan LIMIT 1");
    await expect(
      db.query('UPDATE catatan SET bagian = $1 WHERE id = $2', ['Lain', rows[0].id]),
    ).rejects.toThrow('catatan bersifat append-only');
    await expect(db.query('DELETE FROM catatan WHERE id = $1', [rows[0].id])).rejects.toThrow(
      'catatan bersifat append-only',
    );
  });

  it.each([
    ['produk', 'jenis', 'sachet'],
    ['bahan', 'cara', 'kemasan'],
    ['pesanan', 'status_kirim', 'baru'],
    ['pesanan', 'status_bayar', 'belum'],
    ['produksi', 'status', 'direncanakan'],
    ['ai_riwayat', 'status', 'ok'],
    ['pesanan_baris', 'unit', 'pcs'],
  ])('rejects invalid enum values for %s.%s', async (table, column, valid) => {
    const query = `UPDATE ${table} SET ${column} = $1`;
    await expect(db.query(query, ['liter'])).rejects.toMatchObject({ code: '23514' });
    await expect(db.query(query, [valid])).resolves.toBeDefined();
  });
});
