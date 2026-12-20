import { describe, expect, it } from 'vitest';
import { buildWeeklySeries } from './laporan.rules.js';

describe('buildWeeklySeries', () => {
  it('aligns dates to Monday, sums duplicates in the same week, and fills missing weeks with qty 0', () => {
    const rows = [
      { produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-09', qty: 500 },
      { produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-13', qty: 300 },
      { produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-22', qty: 400 },
      { produkId: 'BV', nama: 'Bugar Vit', tanggal: '2026-12-23', qty: 200 },
    ];
    expect(buildWeeklySeries(rows, {})).toEqual([
      { minggu: '2026-12-07', produkId: 'AL', nama: 'Rempah Pagi', qty: 800 },
      { minggu: '2026-12-14', produkId: 'AL', nama: 'Rempah Pagi', qty: 0 },
      { minggu: '2026-12-21', produkId: 'AL', nama: 'Rempah Pagi', qty: 400 },
      { minggu: '2026-12-07', produkId: 'BV', nama: 'Bugar Vit', qty: 0 },
      { minggu: '2026-12-14', produkId: 'BV', nama: 'Bugar Vit', qty: 0 },
      { minggu: '2026-12-21', produkId: 'BV', nama: 'Bugar Vit', qty: 200 },
    ]);
  });

  it('uses explicit dari and sampai bounds to include leading and trailing zero weeks', () => {
    const rows = [{ produkId: 'AL', nama: 'Rempah Pagi', tanggal: '2026-12-09', qty: 100 }];
    expect(buildWeeklySeries(rows, { dari: '2026-12-02', sampai: '2026-12-20' })).toEqual([
      { minggu: '2026-11-30', produkId: 'AL', nama: 'Rempah Pagi', qty: 0 },
      { minggu: '2026-12-07', produkId: 'AL', nama: 'Rempah Pagi', qty: 100 },
      { minggu: '2026-12-14', produkId: 'AL', nama: 'Rempah Pagi', qty: 0 },
    ]);
  });

  it('returns an empty list when there are no order rows', () => {
    expect(buildWeeklySeries([], { dari: '2026-12-01', sampai: '2026-12-31' })).toEqual([]);
  });
});
