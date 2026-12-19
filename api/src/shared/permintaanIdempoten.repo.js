export async function lockPermintaan(db, akunId, kunci) {
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${akunId}:${kunci}`]);
  await db.query("DELETE FROM permintaan_idempoten WHERE akun_id = $1 AND kunci = $2 AND waktu < now() - interval '24 hours'", [akunId, kunci]);
  const { rows } = await db.query('SELECT endpoint, respons FROM permintaan_idempoten WHERE akun_id = $1 AND kunci = $2', [akunId, kunci]);
  return rows[0];
}
export async function savePermintaan(db, { akunId, kunci, endpoint, respons }) {
  await db.query("INSERT INTO permintaan_idempoten (akun_id, kunci, endpoint, respons, waktu) VALUES ($1, $2, $3, $4, now())", [akunId, kunci, endpoint, JSON.stringify(respons)]);
}
