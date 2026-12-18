export const PERINGATAN_HARI_LIBUR = 'Mulai di hari libur (digeser).';

export function formatPeringatanKelipatan(nama, qty, kelipatan) {
  return `${nama}: ${qty} bukan kelipatan ${kelipatan}.`;
}
