export async function findAiContext(db, intent) {
  if (intent === 'data_produksi') {
    const { rows } = await db.query(
      `SELECT v.produk_id AS "produkId", v.nama, v.isi, f.perkiraan FROM v_isi_gudang v LEFT JOIN forecast f ON f.produk_id = v.produk_id AND f.run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1)`,
    );
    return { saran: rows };
  }
  if (intent === 'data_perkiraan') {
    const { rows } = await db.query(
      `SELECT p.nama, f.perkiraan, f.bawah, f.atas FROM forecast f JOIN produk p ON p.id = f.produk_id WHERE f.run_id = (SELECT id FROM forecast_run ORDER BY waktu DESC, id DESC LIMIT 1)`,
    );
    return { perkiraan: rows };
  }
  if (intent === 'data_bisnis') {
    const { rows } = await db.query(
      `SELECT count(DISTINCT p.id)::int AS nota, COALESCE(sum(b.qty * b.harga), 0)::float AS omzet FROM pesanan p JOIN pesanan_baris b ON b.pesanan_id = p.id WHERE p.status_kirim <> 'batal' AND p.tanggal >= date_trunc('month', current_date)`,
    );
    return { ringkasan: rows[0] };
  }
  return {};
}
export async function insertAiHistory(db, entry) {
  const { rows } = await db.query(
    `INSERT INTO ai_riwayat (waktu, halaman, pertanyaan, intent, skor, jawaban, sumber, filter, status, latensi_ms, oleh) VALUES (now(), $1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10) RETURNING id`,
    [
      entry.halaman,
      entry.pertanyaan,
      entry.intent ?? '',
      entry.skor ?? null,
      entry.jawaban ?? '',
      JSON.stringify(entry.sumber ?? []),
      JSON.stringify({}),
      entry.status,
      entry.latensiMs,
      entry.oleh,
    ],
  );
  return rows[0].id;
}
