import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { resetTestDatabase } from '../test/dbTestSetup.js';
import { seedDemo } from './seedDemo.js';
import { applySkenario as gudangBelumDihitung } from '../seeds/skenario/gudang-belum-dihitung.js';
import { applySkenario as riwayatPendek } from '../seeds/skenario/riwayat-pendek.js';
import { applySkenario as produksiBerjalan } from '../seeds/skenario/produksi-berjalan.js';

const seedDir = fileURLToPath(new URL('../../ds/output/sintetis/seed_web', import.meta.url));
let db;
beforeAll(async () => { db = await resetTestDatabase(); });
afterAll(async () => { await db?.end(); });

describe('seed scenarios', () => {
  it('creates a state without a stock count', async () => {
    await seedDemo(db, seedDir, gudangBelumDihitung);
    expect((await db.query('SELECT count(*)::int AS jumlah FROM hitung_rak')).rows[0].jumlah).toBe(0);
  });
  it('shortens the history of a seeded product', async () => {
    await seedDemo(db, seedDir, riwayatPendek);
    const { rows } = await db.query("SELECT max(pesanan.tanggal) - min(pesanan.tanggal) AS hari FROM pesanan_baris JOIN pesanan ON pesanan.id = pesanan_baris.pesanan_id WHERE pesanan_baris.produk_id = 'AL'");
    expect(rows[0].hari).toBeLessThan(62);
  });
  it('provides a production in progress', async () => {
    await seedDemo(db, seedDir, produksiBerjalan);
    expect((await db.query("SELECT count(*)::int AS jumlah FROM produksi WHERE status = 'dibuat' AND selesai IS NULL")).rows[0].jumlah).toBeGreaterThan(0);
  });
});
