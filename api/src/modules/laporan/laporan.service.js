import { calculatePattern } from './laporan.rules.js';
import {
  findReportOrders,
  findPatternOrders,
  findWarehouseValue,
} from './laporan.repo.js';
function groupMonthly(rows, jenis) {
  const monthly = new Map();
  for (const row of rows) {
    const bulan = row.tanggal.substring(0, 'YYYY-MM'.length);
    const entry = monthly.get(bulan) ?? {
      bulan,
      [jenis === 'sachet' ? 'sachet' : 'kg']: 0,
      omzet: 0,
    };
    entry[jenis === 'sachet' ? 'sachet' : 'kg'] += row.qty;
    entry.omzet += row.qty * row.harga;
    monthly.set(bulan, entry);
  }
  return [...monthly.values()];
}
function calculateUnpaid(rows, perNota) {
  if (!rows.some((row) => row.adaPembayaran)) return null;
  const unpaid = [...perNota.values()].filter(
    (row) => row.nominal > row.pembayaran,
  );
  return {
    nominal: unpaid.reduce((sum, row) => sum + row.nominal - row.pembayaran, 0),
    notaTertua: unpaid[0]?.tanggal ?? null,
  };
}
function compareRevenue(perBulan) {
  const EMPAT_BULAN = 4;
  const PERSEN = 100;
  if (!perBulan.length) return { rata4Bulan: null, persen: null };
  const month = new Date(`${perBulan.at(-1).bulan}-01T00:00:00Z`);
  const amounts = new Map(perBulan.map((row) => [row.bulan, row.omzet]));
  let sum = 0;
  for (let count = 0; count < EMPAT_BULAN; count += 1) {
    month.setUTCMonth(month.getUTCMonth() - 1);
    const key = month.toISOString().substring(0, 'YYYY-MM'.length);
    sum += amounts.get(key) ?? 0;
  }
  const rata4Bulan = sum / EMPAT_BULAN;
  return {
    rata4Bulan,
    persen: rata4Bulan
      ? ((perBulan.at(-1).omzet - rata4Bulan) / rata4Bulan) * PERSEN
      : null,
  };
}
function calculateCards(rows, perBulan, warehouseValue) {
  const perPemesan = new Map();
  const perNota = new Map();
  for (const row of rows) {
    perPemesan.set(
      row.pemesan,
      (perPemesan.get(row.pemesan) ?? 0) + row.qty * row.harga,
    );
    const note = perNota.get(row.id) ?? {
      nominal: row.notaTotal,
      pembayaran: row.pembayaran,
      tanggal: row.tanggal,
    };
    perNota.set(row.id, note);
  }
  const total = [...perPemesan.values()].reduce((sum, value) => sum + value, 0);
  const top = [...perPemesan.entries()].sort(
    (first, second) => second[1] - first[1],
  )[0];
  const belumLunas = calculateUnpaid(rows, perNota);
  return {
    omzetBulanIni: perBulan.at(-1)?.omzet ?? 0,
    omzetBanding: compareRevenue(perBulan),
    belumLunas,
    uangDiGudang: warehouseValue,
    pemesanTerbesar: top ? { nama: top[0], porsi: top[1] / total } : null,
  };
}
export async function readSummary(db, filter) {
  const [rows, warehouseValue] = await Promise.all([
    findReportOrders(db, filter),
    findWarehouseValue(db),
  ]);
  const perBulan = groupMonthly(rows, filter.jenis ?? 'sachet');
  return { kartu: calculateCards(rows, perBulan, warehouseValue), perBulan };
}
export async function readPatterns(db) {
  const rows = await findPatternOrders(db);
  const groups = new Map();
  for (const row of rows)
    groups.set(row.pemesanId, [...(groups.get(row.pemesanId) ?? []), row]);
  return [...groups.values()].map(calculatePattern);
}
