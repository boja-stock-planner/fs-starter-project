export async function recordCatatan(db, { bagian, aksi, objekId, sebelum, sesudah, alasan, oleh }) {
  const { rows } = await db.query(
    'INSERT INTO catatan (waktu, bagian, aksi, objek_id, sebelum, sesudah, alasan, oleh) VALUES (now(), $1, $2, $3, $4::jsonb, $5::jsonb, $6, $7) RETURNING id',
    [bagian, aksi, objekId ?? null, JSON.stringify(sebelum), JSON.stringify(sesudah), alasan, oleh],
  );
  return rows[0].id;
}
