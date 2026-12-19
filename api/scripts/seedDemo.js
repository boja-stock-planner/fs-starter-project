import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createPool, withTransaction } from '../src/shared/db.js';
import { readSeedCsv } from './seedDemo.csv.js';
import { getTodayWib } from '../src/shared/tanggalWib.js';

const SEED_TABLES = [
  'produk',
  'pemesan',
  'bahan',
  'pengaturan',
  'resep_bahan',
  'unggahan',
  'hitung_rak',
  'produksi',
  'forecast_run',
  'pesanan',
  'hitung_rak_baris',
  'produksi_baris',
  'forecast',
  'pesanan_baris',
  'pembayaran',
  'catatan',
  'ai_riwayat',
];

export async function seedDemo(pool, seedDir, applySkenario) {
  const records = await Promise.all(SEED_TABLES.map((table) => readSeedCsv(seedDir, table)));
  return withTransaction(pool, async (tx) => {
    // Demo data is replaced as a whole; TRUNCATE intentionally bypasses the append-only trigger.
    await tx.query(`TRUNCATE ${SEED_TABLES.join(', ')}, permintaan_idempoten RESTART IDENTITY CASCADE`);
    const counts = {};
    for (const [index, table] of SEED_TABLES.entries()) {
      const rows = records[index];
      for (const row of rows) {
        const columns = Object.keys(row);
        const values = columns.map((column) => (row[column] === '' ? null : row[column]));
        const placeholders = columns.map((column, position) => `$${position + 1}`);
        await tx.query(
          `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`,
          values,
        );
      }
      counts[table] = rows.length;
    }
    await tx.query("UPDATE pesanan SET dikirim_pada = tanggal WHERE status_kirim = 'dikirim' AND dikirim_pada IS NULL");
    await tx.query(
      "SELECT setval(pg_get_serial_sequence('catatan', 'id'), COALESCE((SELECT max(id) FROM catatan), 1), EXISTS (SELECT 1 FROM catatan))",
    );
    if (applySkenario) await applySkenario(tx);
    return counts;
  });
}

export async function seedDemoExamples(pool) {
  const tanggal = getTodayWib();
  await withTransaction(pool, async (tx) => {
    await tx.query("UPDATE produksi SET mulai = $1, selesai = $1 WHERE kode IN ('PR-DEMO-01', 'PR-DEMO-02')", [tanggal]);
    const orders = await tx.query(`INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi, dikirim_pada)
      SELECT nomor, (SELECT id FROM pemesan WHERE aktif ORDER BY kode LIMIT 1), $1, kirim, bayar, 0, 0, '', 0, CASE WHEN kirim = 'dikirim' THEN now() ELSE NULL END
      FROM (VALUES ('DEMO-01', 'baru', 'belum'), ('DEMO-02', 'dikirim', 'sebagian')) AS contoh(nomor, kirim, bayar) RETURNING id, no`, [tanggal]);
    for (const order of orders.rows) {
      await tx.query("INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) SELECT $1, id, 100, 'pcs', harga FROM produk WHERE id = 'AL'", [order.id]);
      if (order.no === 'DEMO-02') await tx.query("INSERT INTO pembayaran (pesanan_id, tanggal, nominal, cara) SELECT $1, $2, harga * 50, 'transfer' FROM produk WHERE id = 'AL'", [order.id, tanggal]);
    }
    const production = await tx.query("INSERT INTO produksi (kode, mulai, selesai, status, selesai_pada) VALUES ('PR-DEMO-03', $1, $1, 'selesai', now()) RETURNING id", [tanggal]);
    await tx.query("INSERT INTO produksi_baris (produksi_id, produk_id, rencana, jadi) VALUES ($1, 'AL', 500, 500)", [production.rows[0].id]);
  });
}

async function loadSkenario(args) {
  const scenarioIndex = args.indexOf('--skenario');
  if (scenarioIndex === -1) return undefined;
  const scenarioName = args[scenarioIndex + 1];
  const path = resolve('seeds/skenario', `${scenarioName}.js`);
  if (!/^[a-z]+(?:-[a-z]+)*$/.test(scenarioName || '') || !existsSync(path))
    throw new Error(`Skenario ${scenarioName} tidak ditemukan`);
  return (await import(pathToFileURL(path).href)).applySkenario;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const applySkenario = await loadSkenario(process.argv);
  const pool = createPool(process.env.DATABASE_URL);
  try {
    console.log(
      await seedDemo(
        pool,
        fileURLToPath(new URL('../../ds/output/sintetis/seed_web', import.meta.url)),
        applySkenario,
      ),
    );
    await seedDemoExamples(pool);
  } finally {
    await pool.end();
  }
}
