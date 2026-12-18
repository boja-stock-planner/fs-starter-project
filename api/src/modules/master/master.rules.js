export function formatResep(produk, bahan) {
  let totalGiling = 0;
  let totalLuar = 0;
  for (const baris of bahan) {
    if (baris.cara === 'giling') totalGiling += baris.jumlah;
    if (baris.cara === 'luar') totalLuar += baris.jumlah;
  }
  return {
    produkId: produk.id,
    satuan: produk.jenis === 'sachet' ? 'gram/sachet' : 'kg/kg',
    bahan,
    totalGiling,
    totalLuar,
  };
}

export function isResepValid(produk, resep, gramPerSachet) {
  const batas = produk.jenis === 'kiloan' ? 1 : gramPerSachet;
  return resep.totalGiling <= batas && (produk.jenis !== 'kiloan' || resep.totalLuar === 0);
}
