export async function findStock(db) {
  const { rows } = await db.query(
    `SELECT v.*, f.perkiraan FROM v_isi_gudang v LEFT JOIN forecast f ON f.produk_id = v.produk_id AND f.run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1) ORDER BY v.nama`,
  );
  return rows;
}
export async function findCounts(db) {
  const { rows } = await db.query(
    `SELECT h.id, h.waktu, h.oleh, json_agg(json_build_object('produkId', b.produk_id, 'catatanSistem', b.catatan_sistem, 'hitungan', b.hitungan, 'alasan', b.alasan)) AS baris FROM hitung_rak h JOIN hitung_rak_baris b ON b.hitung_rak_id = h.id GROUP BY h.id ORDER BY h.waktu DESC`,
  );
  return rows;
}
export async function lockCounts(db) {
  await db.query("SELECT pg_advisory_xact_lock(hashtext('hitung_rak'))");
}
export async function insertCount(db, oleh, baris) {
  const { rows } = await db.query(
    'INSERT INTO hitung_rak (waktu, oleh) VALUES (now(), $1) RETURNING id',
    [oleh],
  );
  for (const row of baris)
    await db.query(
      'INSERT INTO hitung_rak_baris (hitung_rak_id, produk_id, catatan_sistem, hitungan, alasan) VALUES ($1, $2, $3, $4, $5)',
      [
        rows[0].id,
        row.produkId,
        row.catatanSistem ?? 0,
        row.hitungan,
        row.alasan ?? null,
      ],
    );
  return rows[0].id;
}
