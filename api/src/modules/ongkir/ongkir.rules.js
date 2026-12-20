export const BERAT_SACHET_GRAM = 12;
export const GRAM_PER_KG = 1000;
export const KURIR_ONGKIR = 'jne:sicepat:jnt';
export const CACHE_TARIF_HOURS = 24;

export function calculateShippingWeight(baris, products) {
  const jenis = new Map(products.map((product) => [product.id, product.jenis]));
  let grams = 0;
  for (const row of baris) {
    const productType = jenis.get(row.produkId);
    if (!productType || (productType === 'sachet' && !Number.isInteger(row.qty))) return null;
    grams += row.qty * (productType === 'sachet' ? BERAT_SACHET_GRAM : GRAM_PER_KG);
  }
  return Number.isSafeInteger(Math.ceil(grams)) ? Math.ceil(grams) : null;
}
