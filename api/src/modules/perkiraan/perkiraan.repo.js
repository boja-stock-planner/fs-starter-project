export async function findRun(db) {
  const { rows } = await db.query(
    `SELECT id, model, waktu, to_char(data_sampai, 'YYYY-MM-DD') AS "dataSampai", metrik, EXISTS (SELECT 1 FROM pesanan WHERE tanggal > forecast_run.data_sampai AND status_kirim <> 'batal') AS basi FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1`,
  );
  return rows[0];
}
export async function findForecast(db, runId) {
  const { rows } = await db.query(
    `SELECT f.produk_id AS "produkId", p.nama, f.perkiraan, f.bawah, f.atas, f.mae, f.status, f.tren FROM forecast f JOIN produk p ON p.id = f.produk_id WHERE f.run_id = $1 ORDER BY p.nama`,
    [runId],
  );
  return rows;
}
export async function findProduct(db, id) {
  const { rows } = await db.query('SELECT id, nama FROM produk WHERE id = $1', [
    id,
  ]);
  return rows[0];
}
export async function findHistory(db, id) {
  const { rows } = await db.query(
    `SELECT to_char(p.tanggal, 'YYYY-MM') AS bulan, sum(b.qty)::float AS sachet FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE b.produk_id = $1 AND b.unit = 'pcs' AND p.status_kirim <> 'batal' GROUP BY 1 ORDER BY 1`,
    [id],
  );
  return rows;
}
