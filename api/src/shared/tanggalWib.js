const ZONA_WIB = 'Asia/Jakarta';
const tanggalFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_WIB,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function getTodayWib(now = new Date()) {
  return tanggalFormatter.format(now);
}
