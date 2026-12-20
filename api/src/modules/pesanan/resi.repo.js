export async function lockTracking(db, id) {
  const { rows } = await db.query(`SELECT status_kirim AS "statusKirim", kurir_kode AS kurir, resi, lacak_terakhir AS tracking,
    lacak_waktu AS "diperbarui", lacak_waktu > now() - interval '3 hours' AS segar
    FROM pesanan WHERE id::text = $1 FOR UPDATE`, [id]);
  return rows[0];
}
export async function saveResi(db, id, { kurir, resi }) {
  await db.query('UPDATE pesanan SET kurir_kode = $2, resi = $3, lacak_terakhir = NULL, lacak_waktu = NULL WHERE id::text = $1', [id, kurir, resi]);
}
export async function saveTracking(db, id, { tracking, waktu = null }) {
  const { rows } = await db.query('UPDATE pesanan SET lacak_terakhir = $2, lacak_waktu = COALESCE($3, now()) WHERE id::text = $1 RETURNING lacak_waktu', [id, tracking, waktu]);
  return rows[0].lacak_waktu;
}

export async function readTrackingCache(db, key) {
  const { rows } = await db.query("SELECT hasil, waktu FROM cache_ongkir WHERE kunci = $1 AND waktu > now() - interval '3 hours'", [key]);
  return rows[0];
}
export async function saveTrackingCache(db, key, tracking) {
  await db.query('INSERT INTO cache_ongkir (kunci, hasil, waktu) VALUES ($1, $2, now()) ON CONFLICT (kunci) DO UPDATE SET hasil = EXCLUDED.hasil, waktu = EXCLUDED.waktu', [key, tracking]);
}
