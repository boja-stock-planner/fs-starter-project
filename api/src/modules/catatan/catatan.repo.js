export async function findCatatan(db, bagian, pagination) {
  const namaBagian = `CASE lower(bagian) WHEN 'gudang' THEN 'Isi gudang' WHEN 'produk' THEN 'Produk' WHEN 'pemesan' THEN 'Pemesan' WHEN 'resep' THEN 'Resep' ELSE bagian END`;
  const filter = `($1::text IS NULL OR lower(${namaBagian}) = lower($1))`;
  const values = [bagian || null];
  const { rows } = await db.query(`SELECT id, waktu, ${namaBagian} AS bagian, aksi, objek_id AS "objekId", sebelum, sesudah, alasan, oleh FROM catatan WHERE ${filter} ORDER BY waktu DESC, id DESC LIMIT $2 OFFSET $3`, [...values, pagination.limit, pagination.offset]);
  const total = await db.query(`SELECT count(*)::int AS jumlah FROM catatan WHERE ${filter}`, values);
  return { rows, total: total.rows[0].jumlah };
}
