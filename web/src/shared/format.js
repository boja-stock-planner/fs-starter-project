const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAYS_LONG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MILLION = 1000000;
const MS_PER_DAY = 86400000;
const EMPTY = '–';
const MAX_INPUT_DECIMALS = 10;
const inputNumberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: MAX_INPUT_DECIMALS });
const shortDateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function formatAngka(number) {
  return number == null ? EMPTY : Math.round(number).toLocaleString('id-ID');
}
export function formatDesimal(number) {
  return number == null ? EMPTY : number.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}
export function formatRupiah(number) {
  return number == null ? EMPTY : `Rp ${formatAngka(number)}`;
}
export function formatRupiahRingkas(number) {
  if (number == null) return EMPTY;
  return number >= MILLION ? `Rp ${formatDesimal(number / MILLION)} jt` : formatRupiah(number);
}
export function formatTanggal(date) {
  return date == null ? EMPTY : `${DAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
export function formatTanggalPanjang(date) {
  return date == null ? EMPTY : `${DAYS_LONG[date.getDay()]}, ${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}
export function formatTanggalRelatif(date, hariIni) {
  if (date == null) return EMPTY;
  const days = Math.round((date - hariIni) / MS_PER_DAY);
  const suffix = { '-1': ' (kemarin)', 0: ' (hari ini)', 1: ' (besok)' };
  return formatTanggalPanjang(date) + (suffix[days] || '');
}

export function formatInputAngka(number) {
  return typeof number === 'number' && Number.isFinite(number) ? inputNumberFormat.format(number) : (number ?? '');
}
export function formatTanggalSingkat(date) {
  return date == null ? EMPTY : shortDateFormat.format(new Date(`${date}T00:00:00Z`));
}
