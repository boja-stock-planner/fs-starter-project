import { withTransaction } from '../../shared/db.js';
import { conflict, notFound, validationError } from '../../shared/httpError.js';
import { CACHE_TARIF_HOURS, calculateShippingWeight, GRAM_PER_KG, KURIR_ONGKIR } from './ongkir.rules.js';
import { findShippingCache, findShippingDestination, findShippingProducts, lockShippingCache, saveShippingCache } from './ongkir.repo.js';

export async function calculateOrderWeight(db, baris) {
  const products = await findShippingProducts(db, baris.map((row) => row.produkId));
  const beratGram = calculateShippingWeight(baris, products);
  if (!beratGram) throw validationError({ baris: 'Periksa produk dan jumlah.' });
  return { beratGram };
}
export async function readShippingRates(db, client, { pemesanId, beratGram }) {
  const destination = await findShippingDestination(db, pemesanId);
  if (!destination) throw notFound('Pemesan tidak ditemukan.');
  if (!destination.tujuanId) throw conflict(`Kota tujuan pemesan ${destination.nama} belum diatur. Atur di Pengaturan → Pemesan.`);
  if (!destination.asalId) throw conflict('Kota asal ongkir belum diatur. Atur di Pengaturan → Angka dasar.');
  client.assertEnabled();
  const beratKg = Math.ceil(beratGram / GRAM_PER_KG);
  const key = JSON.stringify(['tarif', destination.asalId, destination.tujuanId, beratKg, KURIR_ONGKIR]);
  return withTransaction(db, async (tx) => {
    await lockShippingCache(tx, key);
    const cached = await findShippingCache(tx, key, CACHE_TARIF_HOURS);
    if (cached) return { tujuan: destination.tujuanNama, beratKg, sumber: 'rajaongkir', cache: true, pilihan: cached };
    const pilihan = await client.getTarif({ asal: destination.asalId, tujuan: destination.tujuanId, beratGram: beratKg * GRAM_PER_KG, kurir: KURIR_ONGKIR });
    await saveShippingCache(tx, key, pilihan);
    return { tujuan: destination.tujuanNama, beratKg, sumber: 'rajaongkir', cache: false, pilihan };
  });
}
