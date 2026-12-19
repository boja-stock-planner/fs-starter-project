import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createPool, withTransaction } from '../src/shared/db.js';
import { readSeedCsv } from './seedDemo.csv.js';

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
    await tx.query(`TRUNCATE ${SEED_TABLES.join(', ')} RESTART IDENTITY CASCADE`);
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
  } finally {
    await pool.end();
  }
}
