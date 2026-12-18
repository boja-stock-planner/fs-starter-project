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
