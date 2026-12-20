export async function findShippingProducts(db, productIds) {
  const { rows } = await db.query('SELECT id, jenis FROM produk WHERE aktif AND id = ANY($1::text[])', [productIds]);
  return rows;
}
export async function findShippingDestination(db, pemesanId) {
  const { rows } = await db.query(`SELECT nama, tujuan_ongkir_id AS "tujuanId", tujuan_ongkir_nama AS "tujuanNama", (SELECT nilai #>> '{}' FROM pengaturan WHERE kunci = 'asalOngkirId') AS "asalId" FROM pemesan WHERE id = $1`, [pemesanId]);
  return rows[0];
}
export async function lockShippingCache(db, key) {
  await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
}
export async function findShippingCache(db, key, hours) {
  const { rows } = await db.query("SELECT hasil FROM cache_ongkir WHERE kunci = $1 AND waktu > now() - $2 * interval '1 hour'", [key, hours]);
  return rows[0]?.hasil;
}
export async function saveShippingCache(db, key, rates) {
  await db.query('INSERT INTO cache_ongkir (kunci, hasil, waktu) VALUES ($1, $2::jsonb, now()) ON CONFLICT (kunci) DO UPDATE SET hasil = EXCLUDED.hasil, waktu = EXCLUDED.waktu', [key, JSON.stringify(rates)]);
}
