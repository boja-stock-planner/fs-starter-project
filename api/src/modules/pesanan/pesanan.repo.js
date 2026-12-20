const DIGIT_NOMOR_NOTA = 3;

export async function findPemesan(db, id) {
  const { rows } = await db.query('SELECT id FROM pemesan WHERE id = $1 AND aktif', [id]);
  return rows[0];
}
export async function findProduk(db, ids) {
  const { rows } = await db.query('SELECT p.id, p.nama, p.jenis, p.harga, v.isi FROM produk p LEFT JOIN v_isi_gudang v ON v.produk_id = p.id WHERE p.id = ANY($1) AND p.aktif', [ids]);
  return rows;
}
export async function nextNomor(db) {
  await db.query("SELECT pg_advisory_xact_lock(hashtext('nomor_pesanan'))");
  const { rows } = await db.query("SELECT COALESCE(MAX(no::numeric), 0) + 1 AS nomor FROM pesanan WHERE no ~ '^[0-9]+$'");
  return String(rows[0].nomor).padStart(DIGIT_NOMOR_NOTA, '0');
}
export async function insertPesanan(db, pesanan) {
  const { rows } = await db.query(`INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi, catatan)
    VALUES ($1, $2, $3, 'baru', $8, $4, $5, $6, 0, $7) RETURNING id`,
  [pesanan.no, pesanan.pemesanId, pesanan.tanggal, pesanan.diskon, pesanan.ongkir, pesanan.kurir, pesanan.catatan, pesanan.statusBayar]);
  for (const baris of pesanan.baris) await db.query('INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, $2, $3, $4, $5)', [rows[0].id, baris.produkId, baris.qty, baris.unit, baris.harga]);
  return rows[0].id;
}
export async function findPesanan(db, id) {
  const { rows } = await db.query(`SELECT ps.id, ps.no, ps.tanggal::text, ps.status_kirim AS "statusKirim", ps.status_bayar AS "statusBayar", ps.diskon, ps.ongkir, ps.kurir, ps.kurir_kode AS "kurirKode", ps.resi, ps.catatan, ps.revisi,
    json_build_object('id', pm.id, 'nama', pm.nama, 'kode', pm.kode) AS pemesan,
    COALESCE((SELECT json_agg(json_build_object('produkId', b.produk_id, 'nama', p.nama, 'qty', b.qty, 'unit', b.unit, 'harga', b.harga)) FROM pesanan_baris b JOIN produk p ON p.id = b.produk_id WHERE b.pesanan_id = ps.id), '[]') AS baris,
    (COALESCE((SELECT SUM(b.qty * b.harga) FROM pesanan_baris b WHERE b.pesanan_id = ps.id), 0) - ps.diskon + ps.ongkir)::float8 AS total,
    COALESCE((SELECT json_agg(json_build_object('tanggal', py.tanggal, 'nominal', py.nominal, 'cara', py.cara)) FROM pembayaran py WHERE py.pesanan_id = ps.id), '[]') AS pembayaran
    FROM pesanan ps JOIN pemesan pm ON pm.id = ps.pemesan_id WHERE ps.id::text = $1`, [id]);
  return rows[0];
}
export async function findPesananList(db, filter, pagination) {
  const values = [filter.kirim ?? null, filter.bayar ?? null, filter.pemesanId ?? null, filter.dari ?? null, filter.sampai ?? null];
  const base = `WITH daftar AS (
    SELECT ps.id, ps.no, ps.tanggal::text, json_build_object('nama', pm.nama, 'kode', pm.kode) AS pemesan,
      COALESCE(array_agg(p.nama ORDER BY p.nama) FILTER (WHERE p.id IS NOT NULL), ARRAY[]::text[]) AS "namaProduk",
      COUNT(b.produk_id)::int AS "jumlahProduk",
      COALESCE(string_agg(p.nama || ' ' || b.qty::text || CASE WHEN b.unit = 'kg' THEN ' kg' ELSE '' END, ', ' ORDER BY p.nama), '') AS ringkas,
      COALESCE(SUM(b.qty) FILTER (WHERE b.unit = 'pcs'), 0)::float8 AS "totalSachet",
      COALESCE(SUM(b.qty) FILTER (WHERE b.unit = 'kg'), 0)::float8 AS "totalKg",
      (COALESCE(SUM(b.qty * b.harga), 0) - ps.diskon + ps.ongkir)::float8 AS total,
      COALESCE((SELECT SUM(nominal) FROM pembayaran WHERE pesanan_id = ps.id), 0)::float8 AS dibayar,
      ps.status_kirim AS "statusKirim", ps.status_bayar AS "statusBayar", ps.revisi
    FROM pesanan ps JOIN pemesan pm ON pm.id = ps.pemesan_id
    LEFT JOIN pesanan_baris b ON b.pesanan_id = ps.id LEFT JOIN produk p ON p.id = b.produk_id
    WHERE ($1::text IS NULL OR ps.status_kirim = $1) AND ($2::text IS NULL OR ps.status_bayar = $2 OR ($2 = 'belum-lunas' AND ps.status_bayar <> 'lunas' AND ps.status_kirim <> 'batal'))
      AND ($3::uuid IS NULL OR ps.pemesan_id = $3) AND ($4::date IS NULL OR ps.tanggal >= $4) AND ($5::date IS NULL OR ps.tanggal <= $5)
    GROUP BY ps.id, pm.id
  )`;
  const order = { baru: 'tanggal DESC, no DESC', lama: 'tanggal ASC, no ASC', nilai: 'total DESC, no DESC' }[filter.urut];
  const { rows } = await db.query(`${base} SELECT *, total - dibayar AS sisa FROM daftar ORDER BY ${order} LIMIT $6 OFFSET $7`, [...values, pagination.limit, pagination.offset]);
  const totals = await db.query(`${base} SELECT count(*)::int AS total, COALESCE(SUM(total), 0)::float8 AS "jumlahNilai" FROM daftar`, values);
  return { rows, ...totals.rows[0] };
}
export async function lockPesanan(db, id) {
  const { rows } = await db.query('SELECT id FROM pesanan WHERE id::text = $1 FOR UPDATE', [id]);
  return rows[0];
}
export async function replaceBaris(db, { id, baris, statusBayar }) {
  await db.query('DELETE FROM pesanan_baris WHERE pesanan_id = $1', [id]);
  for (const row of baris) await db.query('INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, $2, $3, $4, $5)', [id, row.produkId, row.qty, row.unit, row.harga]);
  await db.query('UPDATE pesanan SET revisi = revisi + 1, status_bayar = $2 WHERE id = $1', [id, statusBayar]);
}
export async function cancelPesanan(db, id) {
  await db.query("UPDATE pesanan SET status_kirim = 'batal', revisi = revisi + 1 WHERE id = $1", [id]);
}
export async function findStokPesanan(db, id) {
  const { rows } = await db.query(`SELECT b.produk_id AS "produkId", p.nama, b.qty::float8 AS butuh, v.isi
    FROM pesanan_baris b JOIN produk p ON p.id = b.produk_id LEFT JOIN v_isi_gudang v ON v.produk_id = p.id
    WHERE b.pesanan_id = $1 AND b.unit = 'pcs' ORDER BY b.produk_id`, [id]);
  return rows;
}
export async function markDikirim(db, id) {
  await db.query("UPDATE pesanan SET status_kirim = 'dikirim', dikirim_pada = now() WHERE id = $1", [id]);
}
export async function insertPembayaran(db, { id, tanggal, nominal, cara }) {
  await db.query('INSERT INTO pembayaran (pesanan_id, tanggal, nominal, cara) VALUES ($1, $2, $3, $4)', [id, tanggal, nominal, cara]);
}
export async function updateStatusBayar(db, id, status) {
  await db.query('UPDATE pesanan SET status_bayar = $2 WHERE id = $1', [id, status]);
}
export async function findSaranPesanan(db, pemesanId) {
  const { rows } = await db.query(`SELECT p.no, p.tanggal::text, COALESCE(json_agg(json_build_object('produkId', b.produk_id, 'qty', b.qty, 'jenis', pr.jenis)) FILTER (WHERE b.produk_id IS NOT NULL), '[]') AS baris
    FROM pesanan p LEFT JOIN pesanan_baris b ON b.pesanan_id = p.id LEFT JOIN produk pr ON pr.id = b.produk_id
    WHERE p.pemesan_id = $1 AND p.status_kirim <> 'batal'
    GROUP BY p.id ORDER BY p.tanggal DESC, p.no DESC LIMIT 3`, [pemesanId]);
  return rows;
}
export async function findExportPesanan(db, filter) {
  const values = [filter.kirim ?? null, filter.bayar ?? null, filter.pemesanId ?? null, filter.dari ?? null, filter.sampai ?? null];
  const order = { baru: 'p.tanggal DESC, p.no DESC', lama: 'p.tanggal ASC, p.no ASC', nilai: 'total DESC, p.no DESC' }[filter.urut];
  const { rows } = await db.query(`SELECT p.no, p.tanggal::text, pm.kode AS "pemesanKode", pm.nama AS "pemesanNama", pm.area,
    p.status_kirim AS "statusKirim", p.status_bayar AS "statusBayar", p.dikirim_pada AS "dikirimPada", p.diskon, p.ongkir, p.kurir, p.catatan, p.revisi,
    (COALESCE(SUM(b.qty * b.harga), 0) - p.diskon + p.ongkir)::float8 AS total,
    COALESCE(json_agg(json_build_object('produkId', b.produk_id, 'nama', pr.nama, 'qty', b.qty::float8, 'unit', b.unit, 'harga', b.harga) ORDER BY b.produk_id) FILTER (WHERE b.produk_id IS NOT NULL), '[]') AS baris,
    COALESCE((SELECT json_agg(json_build_object('tanggal', py.tanggal::text, 'nominal', py.nominal, 'cara', py.cara) ORDER BY py.tanggal, py.id) FROM pembayaran py WHERE py.pesanan_id = p.id), '[]') AS pembayaran
    FROM pesanan p JOIN pemesan pm ON pm.id = p.pemesan_id LEFT JOIN pesanan_baris b ON b.pesanan_id = p.id LEFT JOIN produk pr ON pr.id = b.produk_id
    WHERE ($1::text IS NULL OR p.status_kirim = $1) AND ($2::text IS NULL OR p.status_bayar = $2 OR ($2 = 'belum-lunas' AND p.status_bayar <> 'lunas' AND p.status_kirim <> 'batal'))
      AND ($3::uuid IS NULL OR p.pemesan_id = $3) AND ($4::date IS NULL OR p.tanggal >= $4) AND ($5::date IS NULL OR p.tanggal <= $5)
    GROUP BY p.id, pm.id ORDER BY ${order}`, values);
  return rows;
}
export async function calculateHargaPesanan(db, { baris, diskon, ongkir }) {
  const { rows } = await db.query(`WITH jumlah AS (
      SELECT COALESCE(SUM((baris->>'qty')::numeric * (baris->>'harga')::numeric), 0) AS subtotal
      FROM jsonb_array_elements($1::jsonb) baris
    ), hitungan AS (
      SELECT subtotal, CASE WHEN $2 = '%' THEN floor(subtotal * $3::numeric / 100) ELSE floor($3::numeric) END AS diskon FROM jumlah
    ) SELECT subtotal::float8, diskon::float8, $4::int AS ongkir, (subtotal - diskon + $4::numeric)::float8 AS total FROM hitungan`,
  [JSON.stringify(baris), diskon.satuan, diskon.nilai, ongkir]);
  return rows[0];
}

export async function findRingkasanPesanan(db) {
  const { rows } = await db.query(`WITH daftar AS (
    SELECT ps.status_kirim, ps.tanggal,
      COALESCE((SELECT SUM(b.qty * b.harga) FROM pesanan_baris b WHERE b.pesanan_id = ps.id), 0) - ps.diskon + ps.ongkir AS total,
      COALESCE((SELECT SUM(py.nominal) FROM pembayaran py WHERE py.pesanan_id = ps.id), 0) AS dibayar
    FROM pesanan ps WHERE ps.status_kirim <> 'batal'
  ), bulan AS (SELECT date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta')::date AS awal)
  SELECT json_build_object('jumlahNota', COUNT(*) FILTER (WHERE status_kirim = 'baru')) AS "belumDikirim",
    json_build_object('jumlahNota', COUNT(*) FILTER (WHERE total > dibayar),
      'nominal', COALESCE(SUM(GREATEST(total - dibayar, 0)), 0)::float8) AS "belumLunas",
    json_build_object('bulan', to_char(bulan.awal, 'YYYY-MM'),
      'jumlahNota', COUNT(*) FILTER (WHERE tanggal >= bulan.awal AND tanggal < bulan.awal + INTERVAL '1 month'),
      'nominal', COALESCE(SUM(total) FILTER (WHERE tanggal >= bulan.awal AND tanggal < bulan.awal + INTERVAL '1 month'), 0)::float8) AS "bulanIni"
    FROM bulan LEFT JOIN daftar ON true GROUP BY bulan.awal`);
  return rows[0];
}

export async function findPesananKalender(db, bulan) {
  const { rows } = await db.query(`SELECT ps.id, ps.no, ps.tanggal::text,
    json_build_object('id', pm.id, 'nama', pm.nama) AS pemesan, ps.status_kirim AS "statusKirim"
    FROM pesanan ps JOIN pemesan pm ON pm.id = ps.pemesan_id
    WHERE ps.status_kirim <> 'batal' AND ps.tanggal >= ($1 || '-01')::date
      AND ps.tanggal < ($1 || '-01')::date + INTERVAL '1 month'
    ORDER BY ps.tanggal, ps.no`, [bulan]);
  return rows;
}
