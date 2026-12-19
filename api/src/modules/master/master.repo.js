export async function findProduk(db, jenis) {
  const { rows } = await db.query(
    'SELECT id, nama, jenis, harga, aktif FROM produk WHERE ($1::text IS NULL OR jenis = $1) ORDER BY nama',
    [jenis ?? null],
  );
  return rows;
}
export async function findOne(db, { tabel, id, lock = '' }) {
  const { rows } = await db.query(`SELECT * FROM ${tabel} WHERE id = $1 ${lock}`, [id]);
  return rows[0];
}
export async function insertProduk(db, produk) {
  await db.query(
    'INSERT INTO produk (id, nama, jenis, harga, aktif) VALUES ($1, $2, $3, $4, true)',
    [produk.id, produk.nama, produk.jenis, produk.harga],
  );
}
function formatPemesan(pemesan) {
  const { tujuan_ongkir_id: tujuanOngkirId, tujuan_ongkir_nama: tujuanOngkirNama, ...rest } = pemesan;
  return { ...rest, tujuanOngkirId: tujuanOngkirId ?? null, tujuanOngkirNama: tujuanOngkirNama ?? null };
}
export async function findPemesan(db) {
  const { rows } = await db.query(
    'SELECT id, kode, nama, area, tipe, aktif, tujuan_ongkir_id, tujuan_ongkir_nama FROM pemesan ORDER BY nama',
  );
  return rows.map(formatPemesan);
}
export async function insertPemesan(db, pemesan) {
  const { rows } = await db.query(
    'INSERT INTO pemesan (kode, nama, area, tipe, aktif, tujuan_ongkir_id, tujuan_ongkir_nama) VALUES ($1, $2, $3, $4, true, $5, $6) RETURNING *',
    [pemesan.kode, pemesan.nama, pemesan.area, pemesan.tipe, pemesan.tujuanOngkirId ?? null, pemesan.tujuanOngkirNama ?? null],
  );
  return formatPemesan(rows[0]);
}
export async function updateMaster(db, { tabel, id, perubahan }) {
  const columns = { tujuanOngkirId: 'tujuan_ongkir_id', tujuanOngkirNama: 'tujuan_ongkir_nama' };
  const entries = Object.entries(perubahan).map(([key, value]) => [columns[key] ?? key, value]);
  const PARAMETER_OFFSET = 2;
  const assignments = entries
    .map(([key], index) => `${key} = $${index + PARAMETER_OFFSET}`)
    .join(', ');
  const { rows } = await db.query(`UPDATE ${tabel} SET ${assignments} WHERE id = $1 RETURNING *`, [
    id,
    ...entries.map(([, value]) => value),
  ]);
  return tabel === 'pemesan' ? formatPemesan(rows[0]) : rows[0];
}
export async function findBahan(db, cara) {
  const { rows } = await db.query(
    'SELECT id, nama, cara FROM bahan WHERE ($1::text IS NULL OR cara = $1) ORDER BY nama',
    [cara ?? null],
  );
  return rows;
}
export async function findResep(db, produkId) {
  const { rows } = await db.query(
    'SELECT b.id AS "bahanId", b.nama, b.cara, r.jumlah::float AS jumlah FROM resep_bahan r JOIN bahan b ON b.id = r.bahan_id WHERE r.produk_id = $1 ORDER BY b.nama',
    [produkId],
  );
  return rows;
}
export async function insertBahan(db, bahan) {
  const { rows } = await db.query(
    'INSERT INTO bahan (nama, cara) VALUES ($1, $2) RETURNING id, nama, cara',
    [bahan.nama, bahan.cara],
  );
  return rows[0];
}
export async function replaceResep(db, produkId, bahan) {
  await db.query('DELETE FROM resep_bahan WHERE produk_id = $1', [produkId]);
  for (const baris of bahan)
    await db.query('INSERT INTO resep_bahan (produk_id, bahan_id, jumlah) VALUES ($1, $2, $3)', [
      produkId,
      baris.bahanId,
      baris.jumlah,
    ]);
}
export async function findGramPerSachet(db) {
  const { rows } = await db.query("SELECT nilai FROM pengaturan WHERE kunci = 'gramPerSachet'");
  return rows[0]?.nilai;
}
