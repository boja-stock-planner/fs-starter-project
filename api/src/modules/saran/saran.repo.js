export async function findSaranInputs(db) {
  const { rows } = await db.query(
    `SELECT v.produk_id AS "produkId", v.nama, v.isi, v.hitung_waktu AS "hitungWaktu", f.perkiraan AS "perkiraan30", f.tren, COALESCE(q.rencana, 0)::int AS "dalamProses", run.waktu AS "forecastWaktu" FROM v_isi_gudang v LEFT JOIN LATERAL (SELECT id, waktu FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1) run ON true LEFT JOIN forecast f ON f.run_id = run.id AND f.produk_id = v.produk_id LEFT JOIN LATERAL (SELECT sum(b.rencana) AS rencana FROM produksi_baris b JOIN produksi p ON p.id = b.produksi_id WHERE b.produk_id = v.produk_id AND p.status IN ('direncanakan', 'dibuat')) q ON true ORDER BY v.nama`,
  );
  return rows;
}
export async function findSettings(db) {
  const { rows } = await db.query('SELECT kunci, nilai FROM pengaturan');
  return Object.fromEntries(rows.map((row) => [row.kunci, row.nilai]));
}
