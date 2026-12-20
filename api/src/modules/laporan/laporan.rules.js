export { calculatePattern } from '../../shared/polaPemesan.rules.js';

const DAY_MS = 86400000;
const DAYS_PER_WEEK = 7;
const MONDAY_OFFSET = 6;
const DATE_TEXT_LENGTH = 10;

function mondayOf(dateText) {
  const date = new Date(`${dateText}T00:00:00Z`);
  const offset = (date.getUTCDay() + MONDAY_OFFSET) % DAYS_PER_WEEK;
  return new Date(date.getTime() - offset * DAY_MS).toISOString().slice(0, DATE_TEXT_LENGTH);
}

function listMondays(startMonday, endMonday) {
  const weeks = [];
  let cursor = new Date(`${startMonday}T00:00:00Z`).getTime();
  const limit = new Date(`${endMonday}T00:00:00Z`).getTime();
  while (cursor <= limit) {
    weeks.push(new Date(cursor).toISOString().slice(0, DATE_TEXT_LENGTH));
    cursor += DAYS_PER_WEEK * DAY_MS;
  }
  return weeks;
}

function aggregateByProductWeek(rows) {
  const products = new Map();
  const totals = new Map();
  const weeks = [];
  for (const row of rows) {
    const minggu = mondayOf(row.tanggal);
    weeks.push(minggu);
    products.set(row.produkId, row.nama);
    const key = `${row.produkId}:${minggu}`;
    totals.set(key, (totals.get(key) ?? 0) + row.qty);
  }
  weeks.sort();
  return { products, totals, firstWeek: weeks[0], lastWeek: weeks.at(-1) };
}

export function buildWeeklySeries(rows, filter = {}) {
  if (!rows.length) return [];
  const { products, totals, firstWeek, lastWeek } = aggregateByProductWeek(rows);
  const startMonday = filter.dari ? mondayOf(filter.dari) : firstWeek;
  const endMonday = filter.sampai ? mondayOf(filter.sampai) : lastWeek;
  const mondays = listMondays(startMonday, endMonday);
  const series = [];
  for (const [produkId, nama] of products.entries()) {
    for (const minggu of mondays) {
      series.push({ minggu, produkId, nama, qty: totals.get(`${produkId}:${minggu}`) ?? 0 });
    }
  }
  return series;
}
