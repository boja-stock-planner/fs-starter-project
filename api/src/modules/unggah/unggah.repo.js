export async function findUnggahan(db) {
  const { rows } = await db.query(
    'SELECT id, waktu, nama_file AS "namaFile", baris_ok AS "barisOk", baris_gagal AS "barisGagal", galat FROM unggahan ORDER BY waktu DESC, id DESC',
  );
  return rows;
}
export async function findMaster(db) {
  const pemesans = await db.query('SELECT id, kode, nama FROM pemesan');
  const produks = await db.query('SELECT id, nama, jenis FROM produk');
  return { pemesans: pemesans.rows, produks: produks.rows };
}
export async function insertUnggahan(db, { namaFile, jumlah, galat }) {
  const { rows } = await db.query(
    'INSERT INTO unggahan (waktu, nama_file, baris_ok, baris_gagal, galat) VALUES (now(), $1, $2, $3, $4::jsonb) RETURNING id',
    [namaFile, jumlah, galat.length, JSON.stringify(galat)],
  );
  return rows[0].id;
}
export async function insertPesanan(db, row, unggahanId) {
  const { rows } = await db.query(
    "INSERT INTO pesanan (no, pemesan_id, tanggal, status_kirim, status_bayar, diskon, ongkir, kurir, revisi, unggahan_id) VALUES ($1, $2, $3, 'baru', 'belum', 0, 0, '', 0, $4) ON CONFLICT (no) DO NOTHING RETURNING id",
    [row.no, row.pemesanId, row.tanggal, unggahanId],
  );
  return rows[0]?.id;
}
export async function insertBaris(db, pesananId, row) {
  await db.query(
    'INSERT INTO pesanan_baris (pesanan_id, produk_id, qty, unit, harga) VALUES ($1, $2, $3, $4, $5)',
    [pesananId, row.produkId, row.qty, row.unit, row.harga],
  );
}
export async function findPesananAndLock(db, nomor) {
  const { rows } = await db.query(
    'SELECT id, pemesan_id AS "pemesanId", to_char(tanggal, \'YYYY-MM-DD\') AS tanggal FROM pesanan WHERE no = $1 FOR UPDATE',
    [nomor],
  );
  return rows[0];
}
export async function findBaris(db, pesananId, produkId) {
  const { rows } = await db.query(
    'SELECT qty::float AS qty, unit, harga FROM pesanan_baris WHERE pesanan_id = $1 AND produk_id = $2',
    [pesananId, produkId],
  );
  return rows[0];
}
export async function updateUnggahan(db, { unggahanId, jumlah, galat }) {
  await db.query(
    'UPDATE unggahan SET baris_ok = $2, baris_gagal = $3, galat = $4::jsonb WHERE id = $1',
    [unggahanId, jumlah, galat.length, JSON.stringify(galat)],
  );
}
export async function findPesanan(db, nomor) {
  const { rows } = await db.query(
    'SELECT id, pemesan_id AS "pemesanId", to_char(tanggal, \'YYYY-MM-DD\') AS tanggal FROM pesanan WHERE no = $1',
    [nomor],
  );
  return rows[0];
}
export async function restoreNota(db, id, nota) {
  await db.query(`UPDATE pesanan SET status_kirim = $2, status_bayar = $3, dikirim_pada = $4, diskon = $5, ongkir = $6, kurir = $7, catatan = $8, revisi = $9 WHERE id = $1`,
    [id, nota.statusKirim, nota.statusBayar, nota.dikirimPada, nota.diskon, nota.ongkir, nota.kurir, nota.catatan, nota.revisi]);
  for (const bayar of nota.pembayaran) await db.query('INSERT INTO pembayaran (pesanan_id, tanggal, nominal, cara) VALUES ($1, $2, $3, $4)', [id, bayar.tanggal, bayar.nominal, bayar.cara]);
}
export async function findRestoredNota(db, id) {
  const { rows } = await db.query(`SELECT p.no, p.tanggal::text, pm.kode AS "pemesanKode", p.status_kirim AS "statusKirim", p.status_bayar AS "statusBayar", p.dikirim_pada AS "dikirimPada", p.diskon, p.ongkir, p.kurir, p.catatan, p.revisi,
    COALESCE((SELECT json_agg(json_build_object('produkId', b.produk_id, 'qty', b.qty::float8, 'unit', b.unit, 'harga', b.harga) ORDER BY b.produk_id) FROM pesanan_baris b WHERE b.pesanan_id = p.id), '[]') AS baris,
    COALESCE((SELECT json_agg(json_build_object('tanggal', py.tanggal::text, 'nominal', py.nominal, 'cara', py.cara) ORDER BY py.tanggal, py.nominal, py.cara) FROM pembayaran py WHERE py.pesanan_id = p.id), '[]') AS pembayaran
    FROM pesanan p JOIN pemesan pm ON pm.id = p.pemesan_id WHERE p.id = $1`, [id]);
  return rows[0];
}
export async function findStokImport(db, produkIds, dikirimPada) {
  const { rows } = await db.query('SELECT produk_id AS "produkId", isi FROM v_isi_gudang WHERE produk_id = ANY($1::text[]) AND hitung_waktu IS NOT NULL AND $2::timestamptz > hitung_waktu', [produkIds, dikirimPada]);
  return rows;
}
