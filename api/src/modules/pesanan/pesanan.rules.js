export const PERSEN_PENUH = 100;
const KELIPATAN_SACHET = 500;
export function calculateSaranPesanan(nota) {
  const jumlah = new Map();
  for (const pesanan of nota) for (const row of pesanan.baris) {
    const sebelumnya = jumlah.get(row.produkId) ?? { qty: 0, jenis: row.jenis };
    sebelumnya.qty += Number(row.qty);
    jumlah.set(row.produkId, sebelumnya);
  }
  return [...jumlah].map(([produkId, row]) => {
    const kelipatan = row.jenis === 'sachet' ? KELIPATAN_SACHET : 1;
    return { produkId, qty: Math.round(row.qty / nota.length / kelipatan) * kelipatan };
  }).filter((row) => row.qty > 0);
}
