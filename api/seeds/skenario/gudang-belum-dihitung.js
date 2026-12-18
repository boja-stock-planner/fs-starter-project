export async function applySkenario(db) {
  await db.query('DELETE FROM hitung_rak_baris');
  await db.query('DELETE FROM hitung_rak');
}
