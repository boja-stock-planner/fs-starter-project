export async function applySkenario(db) {
  await db.query("UPDATE produksi SET status = 'dibuat', selesai = NULL WHERE id = (SELECT id FROM produksi ORDER BY kode LIMIT 1)");
}
