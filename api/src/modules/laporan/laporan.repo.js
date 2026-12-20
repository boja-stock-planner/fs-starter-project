export async function findReportOrders(db, filter) {
  const { rows } = await db.query(
    `SELECT p.id, p.pemesan_id AS "pemesanId", pm.nama AS pemesan, to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, b.qty::float AS qty, b.harga, pr.jenis, (SELECT COALESCE(sum(n.qty * n.harga), 0)::float FROM pesanan_baris n WHERE n.pesanan_id = p.id) - p.diskon + p.ongkir AS "notaTotal", COALESCE(pay.nominal, 0)::float AS pembayaran, (pay.nominal IS NOT NULL) AS "adaPembayaran" FROM pesanan p JOIN pemesan pm ON pm.id = p.pemesan_id JOIN pesanan_baris b ON b.pesanan_id = p.id JOIN produk pr ON pr.id = b.produk_id LEFT JOIN LATERAL (SELECT sum(nominal) AS nominal FROM pembayaran WHERE pesanan_id = p.id) pay ON true WHERE p.status_kirim <> 'batal' AND ($1::date IS NULL OR p.tanggal >= $1) AND ($2::date IS NULL OR p.tanggal <= $2) AND pr.jenis = $3 AND ($4::uuid IS NULL OR p.pemesan_id = $4) ORDER BY p.tanggal`,
    [
      filter.dari ?? null,
      filter.sampai ?? null,
      filter.jenis ?? 'sachet',
      filter.pemesanId || null,
    ],
  );
  return rows;
}
export async function findPatternOrders(db) {
  const { rows } = await db.query(
    `SELECT pm.id AS "pemesanId", pm.nama, p.id AS "pesananId", to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, COALESCE(sum(CASE WHEN b.unit = 'pcs' THEN b.qty ELSE 0 END), 0)::float AS sachet FROM pemesan pm LEFT JOIN pesanan p ON p.pemesan_id = pm.id AND p.status_kirim <> 'batal' LEFT JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE pm.aktif GROUP BY pm.id, p.id ORDER BY pm.nama, p.tanggal`,
  );
  return rows;
}
export async function findWarehouseValue(db) {
  const { rows } = await db.query(
    `SELECT sum(v.isi * p.harga)::float AS nilai FROM v_isi_gudang v JOIN produk p ON p.id = v.produk_id`,
  );
  return rows[0].nilai;
}
export async function findTopProducts(db, filter) {
  const { rows } = await db.query(
    `SELECT pr.id AS "produkId", pr.nama, sum(b.qty)::float AS qty, max(b.unit) AS unit FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id JOIN produk pr ON pr.id = b.produk_id WHERE p.status_kirim <> 'batal' AND ($1::date IS NULL OR p.tanggal >= $1) AND ($2::date IS NULL OR p.tanggal <= $2) AND pr.jenis = $3 AND ($4::uuid IS NULL OR p.pemesan_id = $4) GROUP BY pr.id ORDER BY qty DESC, pr.nama`,
    [filter.dari ?? null, filter.sampai ?? null, filter.jenis ?? 'sachet', filter.pemesanId || null],
  );
  return rows;
}
export async function findRhythmSettings(db) {
  const { rows } = await db.query("SELECT kunci, nilai FROM pengaturan WHERE kunci IN ('kemasPerHari', 'masaSimpan')");
  return Object.fromEntries(rows.map(({ kunci, nilai }) => [kunci, nilai]));
}
export async function findWeeklyOrders(db, filter) {
  const { rows } = await db.query(
    `SELECT pr.id AS "produkId", pr.nama, to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, b.qty::float AS qty FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id JOIN produk pr ON pr.id = b.produk_id WHERE p.status_kirim <> 'batal' AND ($1::date IS NULL OR p.tanggal >= $1) AND ($2::date IS NULL OR p.tanggal <= $2) AND pr.jenis = $3 AND ($4::uuid IS NULL OR p.pemesan_id = $4) ORDER BY p.tanggal, pr.nama`,
    [filter.dari ?? null, filter.sampai ?? null, filter.jenis ?? 'sachet', filter.pemesanId || null],
  );
  return rows;
}
