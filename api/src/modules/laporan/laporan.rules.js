const DAY_MS = 86400000;
const TERATUR_MAX_SPREAD = 8;
const CUKUP_MAX_SPREAD = 16;
const MIN_NOTA_TERATUR = 4;
const MIN_NOTA_BELUM_TERATUR = 3;
function classifyPattern(jumlahNota, min, max) {
  let pola = 'belum_ada';
  if (jumlahNota >= MIN_NOTA_TERATUR && max - min <= TERATUR_MAX_SPREAD)
    pola = 'teratur';
  else if (jumlahNota >= MIN_NOTA_TERATUR && max - min <= CUKUP_MAX_SPREAD)
    pola = 'cukup_teratur';
  else if (jumlahNota >= MIN_NOTA_BELUM_TERATUR) pola = 'belum_teratur';
  return pola;
}
function findNextDate(pola, dates, average) {
  if (pola !== 'teratur' && pola !== 'cukup_teratur') return null;
  return new Date(dates.at(-1).getTime() + Math.round(average) * DAY_MS)
    .toISOString()
    .split('T')[0];
}
export function calculatePattern(rows) {
  const notes = rows.filter((row) => row.pesananId);
  const dates = notes.map((row) => new Date(`${row.tanggal}T00:00:00Z`));
  const gaps = dates
    .slice(1)
    .map((date, index) => (date - dates[index]) / DAY_MS);
  const average = gaps.length
    ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length
    : null;
  const min = gaps.length ? Math.min(...gaps) : null;
  const max = gaps.length ? Math.max(...gaps) : null;
  const pola = classifyPattern(notes.length, min, max);
  const terakhir = notes.at(-1)?.tanggal ?? null;
  const berikutnya = findNextDate(pola, dates, average);
  return {
    pemesanId: rows[0].pemesanId,
    nama: rows[0].nama,
    jumlahNota: notes.length,
    riwayat: notes.map((row) => row.tanggal),
    jarakMin: min,
    jarakMaks: max,
    jarakRata: average,
    terakhir,
    berikutnya,
    rataSachet: notes.length
      ? notes.reduce((sum, row) => sum + row.sachet, 0) / notes.length
      : null,
    pola,
  };
}
