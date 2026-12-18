const PERSEN = 100;
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);

export function formatRingkasan(count) {
  return `${count} racikan perlu dibuat`;
}

export function explainSaran(row, saran, settings) {
  if (saran.perlu == null) return [];
  return [
    `Perkiraan 30 hari ${format(row.perkiraan30)} → ±${format(saran.perHari)}/hari`,
    `Target aman min(${format(saran.perHari)} × (${settings.jarakProduksi} + ${settings.hariBikin}) × ${format(1 + settings.cadangan / PERSEN)}, ${format(saran.batasSimpan ?? 0)}) = ${format(saran.target)}`,
    `Dikurangi isi gudang ${format(row.isi)} dan produksi ${format(row.dalamProses)} → ${format(saran.perlu)}`,
  ];
}
