import { calculateSaran } from '../../shared/saran.rules.js';
import { calculatePattern } from '../../shared/polaPemesan.rules.js';
import { calculateMaterials } from '../../shared/hitung.materials.js';
import { DAYS_PER_FORECAST } from './ai.rules.js';

const MAX_PESANAN_KONTEKS = 20;
export async function findRecipeSecrets(db) {
  const { rows } = await db.query('SELECT DISTINCT b.nama, r.jumlah::text AS jumlah FROM resep_bahan r JOIN bahan b ON b.id = r.bahan_id');
  return rows;
}
export async function findAiNames(db) {
  const [produk, pemesan] = await Promise.all([
    db.query('SELECT id, nama, alias FROM produk WHERE aktif'),
    db.query('SELECT id, nama, area FROM pemesan WHERE aktif'),
  ]);
  return { produk: produk.rows, pemesan: pemesan.rows };
}
export async function findAiRecipe(db, produkId) {
  const [produk, resep] = await Promise.all([
    db.query('SELECT id, nama, jenis FROM produk WHERE id = $1', [produkId]),
    db.query('SELECT r.produk_id AS "produkId", b.nama, b.cara, r.jumlah::float AS jumlah FROM resep_bahan r JOIN bahan b ON b.id = r.bahan_id WHERE r.produk_id = $1', [produkId]),
  ]);
  return { produk: produk.rows[0], resep: resep.rows };
}
function isPlanAvailable(produk, resep, filter) {
  if (!produk) return false;
  if (filter.unit === 'pcs') return produk.jenis === 'sachet' && resep.length > 0;
  return produk.jenis === 'kiloan';
}
async function calculateAiPlan(db, filter, pengaturan) {
  if (!filter.produkId || !filter.jumlah) return null;
  const { produk, resep } = await findAiRecipe(db, filter.produkId);
  if (!isPlanAvailable(produk, resep, filter)) return null;
  const request = { sachet: [], kiloan: [] };
  if (filter.unit === 'pcs') request.sachet.push({ produkId: produk.id, qty: filter.jumlah });
  else request.kiloan.push({ produkId: produk.id, ['kg']: filter.jumlah });
  const materials = calculateMaterials({ ...request, products: new Map([[produk.id, produk]]), recipes: resep, settings: pengaturan });
  return { totalSachet: filter.unit === 'pcs' ? filter.jumlah : 0, bubukKg: materials.bubukKg, mentahKg: materials.mentahKg };
}
export async function buildKonteksProduksi(db, filter) {
  const [saran, settings] = await Promise.all([
    db.query(`SELECT v.produk_id AS "produkId", v.nama, v.isi, f.perkiraan AS "perkiraan30", COALESCE(q.rencana, 0)::int AS "dalamProses" FROM v_isi_gudang v LEFT JOIN forecast f ON f.produk_id = v.produk_id AND f.run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1) LEFT JOIN LATERAL (SELECT sum(b.rencana) AS rencana FROM produksi_baris b JOIN produksi p ON p.id = b.produksi_id WHERE b.produk_id = v.produk_id AND p.status IN ('direncanakan', 'dibuat')) q ON true WHERE ($1::text IS NULL OR v.produk_id = $1)`, [filter.produkId ?? null]),
    db.query('SELECT kunci, nilai FROM pengaturan'),
  ]);
  const pengaturan = Object.fromEntries(settings.rows.map(({ kunci, nilai }) => [kunci, nilai]));
  const hitung = await calculateAiPlan(db, filter, pengaturan);
  return { saran: saran.rows.map((row) => ({ ...row, ...calculateSaran({ perkiraan30: row.perkiraan30, isiGudang: row.isi, dalamProses: row.dalamProses, pengaturan }) })), ...(hitung && { hitung }), pengaturan };
}
function summarizePatterns(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.pemesanId)) groups.set(row.pemesanId, []);
    groups.get(row.pemesanId).push(row);
  }
  return [...groups.values()].map(calculatePattern);
}
export async function buildKonteksPerkiraan(db, filter) {
  const [perkiraan, polaPemesan] = await Promise.all([
    db.query(`SELECT p.id AS "produkId", p.nama, f.perkiraan, f.bawah, f.atas, f.tren, to_char(f.periode_mulai, 'YYYY-MM-DD') AS "periodeMulai", to_char(f.periode_mulai + ($4::int - 1), 'YYYY-MM-DD') AS "periodeSelesai" FROM forecast f JOIN produk p ON p.id = f.produk_id WHERE f.run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1) AND ($1::text IS NULL OR p.id = $1) AND f.periode_mulai <= $3::date AND f.periode_mulai + ($4::int - 1) >= $2::date`, [filter.produkId ?? null, filter.dari, filter.sampai, DAYS_PER_FORECAST]),
    db.query(`SELECT pm.id AS "pemesanId", pm.nama, p.id AS "pesananId", to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, COALESCE(sum(CASE WHEN b.unit = 'pcs' THEN b.qty ELSE 0 END), 0)::float AS sachet FROM pemesan pm LEFT JOIN pesanan p ON p.pemesan_id = pm.id AND p.status_kirim <> 'batal' LEFT JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE pm.aktif AND ($1::uuid IS NULL OR pm.id = $1) AND ($2::text IS NULL OR lower(pm.area) = lower($2)) GROUP BY pm.id, p.id ORDER BY pm.nama, p.tanggal`, [filter.pemesanId ?? null, filter.area ?? null]),
  ]);
  return { perkiraan: perkiraan.rows, faktor: [], polaPemesan: summarizePatterns(polaPemesan.rows) };
}
export async function buildKonteksBisnis(db, filter) {
  const { rows } = await db.query(`SELECT p.id, p.no, to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, pm.nama AS pemesan, p.status_bayar AS "statusBayar", (COALESCE((SELECT sum(b.qty * b.harga) FROM pesanan_baris b WHERE b.pesanan_id = p.id), 0) - p.diskon + p.ongkir)::float AS total, COALESCE((SELECT sum(nominal) FROM pembayaran WHERE pesanan_id = p.id), 0)::float AS pembayaran FROM pesanan p JOIN pemesan pm ON pm.id = p.pemesan_id WHERE p.status_kirim <> 'batal' AND p.tanggal BETWEEN $1::date AND $2::date AND ($3::uuid IS NULL OR p.pemesan_id = $3) AND ($4::text IS NULL OR lower(pm.area) = lower($4)) AND ($5::text IS NULL OR EXISTS (SELECT 1 FROM pesanan_baris b WHERE b.pesanan_id = p.id AND b.produk_id = $5)) ORDER BY p.tanggal DESC, p.no DESC`, [filter.dari, filter.sampai, filter.pemesanId ?? null, filter.area ?? null, filter.produkId ?? null]);
  const ringkasan = { nota: rows.length, omzet: 0, piutang: 0 };
  for (const pesanan of rows) {
    ringkasan.omzet += pesanan.total;
    ringkasan.piutang += Math.max(0, pesanan.total - pesanan.pembayaran);
  }
  return { ringkasan, pesanan: rows.slice(0, MAX_PESANAN_KONTEKS) };
}
export async function insertAiHistory(db, entry) {
  const { rows } = await db.query(
    `INSERT INTO ai_riwayat (waktu, halaman, pertanyaan, intent, skor, jawaban, sumber, filter, status, latensi_ms, oleh) VALUES (now(), $1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10) RETURNING id`,
    [
      entry.halaman,
      entry.pertanyaan,
      entry.intent ?? '',
      entry.skor ?? null,
      entry.jawaban ?? '',
      JSON.stringify(entry.sumber ?? []),
      JSON.stringify(entry.filter ?? {}),
      entry.status,
      entry.latensiMs,
      entry.oleh,
    ],
  );
  return rows[0].id;
}
export async function findAiHistory(db, { limit, offset }) {
  const [history, total] = await Promise.all([
    db.query('SELECT id, waktu, halaman, pertanyaan, intent, skor, jawaban, sumber, filter, status, latensi_ms AS "latensiMs" FROM ai_riwayat ORDER BY waktu DESC, id DESC LIMIT $1 OFFSET $2', [limit, offset]),
    db.query('SELECT count(*)::int AS jumlah FROM ai_riwayat'),
  ]);
  return { rows: history.rows, total: total.rows[0].jumlah };
}
