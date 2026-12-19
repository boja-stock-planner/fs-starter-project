export const PERSEN_PENUH = 100;
export function calculateStatusBayar(dibayar, total) {
  if (dibayar >= total) return 'lunas';
  if (dibayar > 0) return 'sebagian';
  return 'belum';
}
