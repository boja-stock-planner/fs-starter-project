export async function lockForecast(tx) {
  await tx.query("SELECT pg_advisory_xact_lock(hashtext('forecast-refresh'))");
}
export async function findForecastOrders(tx) {
  const { rows } = await tx.query(
    "SELECT to_char(p.tanggal, 'YYYY-MM-DD') AS tanggal, b.produk_id AS \"produkId\", b.qty::float AS qty FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE p.status_kirim <> 'batal' AND b.unit = 'pcs' ORDER BY p.tanggal, b.produk_id",
  );
  return rows;
}
export async function insertForecastRun(tx, forecast) {
  const { rows } = await tx.query(
    'INSERT INTO forecast_run (waktu, model, metrik, data_sampai) VALUES (now(), $1, $2::jsonb, $3) RETURNING id',
    [forecast.model, JSON.stringify(forecast.metrik), forecast.dataSampai],
  );
  return rows[0].id;
}
export async function insertForecast(tx, runId, forecast) {
  for (const baris of forecast.hasil) {
    await tx.query(
      'INSERT INTO forecast (run_id, produk_id, periode_mulai, perkiraan, bawah, atas, mae, status, tren) VALUES ($1, $2, $3::date + 1, $4, $5, $6, $7, $8, $9::jsonb)',
      [
        runId,
        baris.produkId,
        forecast.dataSampai,
        baris.perkiraan ?? null,
        baris.bawah ?? null,
        baris.atas ?? null,
        baris.mae ?? null,
        baris.status,
        JSON.stringify(baris.tren ?? null),
      ],
    );
  }
}
