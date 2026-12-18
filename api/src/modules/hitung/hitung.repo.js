export async function findHitungProducts(db, ids) {
  const { rows } = await db.query(
    'SELECT id, nama, jenis, aktif FROM produk WHERE id = ANY($1::text[])',
    [ids],
  );
  return rows;
}
export async function findHitungRecipes(db, ids) {
  const { rows } = await db.query(
    'SELECT r.produk_id AS "produkId", b.nama, b.cara, r.jumlah::float AS jumlah FROM resep_bahan r JOIN bahan b ON b.id = r.bahan_id WHERE r.produk_id = ANY($1::text[])',
    [ids],
  );
  return rows;
}
export async function findHitungSettings(db) {
  const { rows } = await db.query('SELECT kunci, nilai FROM pengaturan');
  return Object.fromEntries(rows.map((row) => [row.kunci, row.nilai]));
}
