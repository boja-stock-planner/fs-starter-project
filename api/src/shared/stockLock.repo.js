export async function lockProdukStok(db, produkIds) {
  for (const id of [...new Set(produkIds)].sort())
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`stok:${id}`]);
}
