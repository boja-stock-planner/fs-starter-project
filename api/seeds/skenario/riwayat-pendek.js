const PRODUK_CONTOH_ID = 'AL';
const RIWAYAT_MAKS_BULAN = 2;

export async function applySkenario(db) {
  await db.query(`DELETE FROM pesanan_baris WHERE produk_id = $1 AND pesanan_id IN (
    SELECT id FROM pesanan WHERE tanggal <= (SELECT max(tanggal) FROM pesanan) - ($2 * INTERVAL '1 month')
  )`, [PRODUK_CONTOH_ID, RIWAYAT_MAKS_BULAN]);
}
