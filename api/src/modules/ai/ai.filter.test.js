import { describe, expect, it } from 'vitest';
import * as aiRules from './ai.rules.js';

const daftar = {
  produk: [{ id: 'RP', nama: 'Jamu Rempah Pagi', alias: 'RP special;rempah unggulan' }, { id: 'KR', nama: 'Kopi Rempah' }, { id: 'KA', nama: 'Kunyit Asam' }, { id: 'JS', nama: 'Jahe Segar' }],
  pemesan: [{ id: 'p1', nama: 'Kedai Purnama', area: 'Palembang' }, { id: 'p2', nama: 'Warung Melati', area: 'Bandung' }, { id: 'p3', nama: 'Toko Pelangi', area: 'Surabaya' }, { id: 'p4', nama: 'Kafe Nusantara', area: 'Bogor' }],
};
const hariIni = '2026-12-19';
const cases = [
  ['omzet hari ini', 'data_bisnis', '2026-12-19', '2026-12-19'],
  ['nota tadi', 'data_bisnis', '2026-12-19', '2026-12-19'],
  ['omzet kemarin', 'data_bisnis', '2026-12-18', '2026-12-18'],
  ['nota kmrn', 'data_bisnis', '2026-12-18', '2026-12-18'],
  ['omzet minggu ini', 'data_bisnis', '2026-12-14', '2026-12-19'],
  ['nota pekan ini', 'data_bisnis', '2026-12-14', '2026-12-19'],
  ['omzet minggu lalu', 'data_bisnis', '2026-12-07', '2026-12-13'],
  ['nota minggu kmrn', 'data_bisnis', '2026-12-07', '2026-12-13'],
  ['omzet bulan ini', 'data_bisnis', '2026-12-01', '2026-12-19'],
  ['nota bln ini', 'data_bisnis', '2026-12-01', '2026-12-19'],
  ['omzet bulan lalu', 'data_bisnis', '2026-11-01', '2026-11-30'],
  ['nota bln lalu', 'data_bisnis', '2026-11-01', '2026-11-30'],
  ['omzet bulan kemarin', 'data_bisnis', '2026-11-01', '2026-11-30'],
  ['nota tahun ini', 'data_bisnis', '2026-01-01', '2026-12-19'],
  ['omzet tahun lalu', 'data_bisnis', '2025-01-01', '2025-12-31'],
  ['nota 7 hari terakhir', 'data_bisnis', '2026-12-13', '2026-12-19'],
  ['omzet Maret 2025', 'data_bisnis', '2025-03-01', '2025-03-31'],
  ['perkiraan bulan depan', 'data_perkiraan', '2027-01-01', '2027-01-31'],
  ['perkiraan 30 hari ke depan', 'data_perkiraan', '2026-12-19', '2027-01-17'],
  ['perkiraan', 'data_perkiraan', '2026-12-19', '2027-01-17'],
];
describe('pengenalan filter pertanyaan', () => {
  it.each(cases.map(([pertanyaan, intent, dari, sampai], index) => ({ pertanyaan, intent, dari, sampai, index })))('$pertanyaan', ({ pertanyaan, intent, dari, sampai, index }) => {
    const entry = intent === 'data_bisnis' ? daftar.pemesan[index % daftar.pemesan.length] : daftar.produk[index % daftar.produk.length];
    const nama = entry.nama;
    const identitas = intent === 'data_bisnis' ? { pemesanId: entry.id } : { produkId: entry.id };
    expect(aiRules.findAiFilter({ pertanyaan: `${pertanyaan} ${nama}`, intent, daftar, hariIni })).toMatchObject({ dari, sampai, ...identitas });
  });
  it('returns matching product names for ambiguous short names', () => {
    const names = { produk: [{ id: 'A', nama: 'Jamu Kunyit Asam' }, { id: 'B', nama: 'Bubuk Kunyit Asam' }], pemesan: [] };
    expect(aiRules.findAiFilter({ pertanyaan: 'kunyit asam', intent: 'data_perkiraan', daftar: names, hariIni })).toMatchObject({ pilihanProduk: ['Jamu Kunyit Asam', 'Bubuk Kunyit Asam'] });
    expect(aiRules.findAiFilter({ pertanyaan: 'Bubuk Kunyit Asam', intent: 'data_perkiraan', daftar: names, hariIni })).toMatchObject({ produkId: 'B' });
  });
  it('returns matching customer names for ambiguous names', () => {
    const names = { produk: [], pemesan: [{ id: 'p1', nama: 'Warung Mawar', area: 'Bogor' }, { id: 'p2', nama: 'Kedai Mawar', area: 'Bandung' }] };
    expect(aiRules.findAiFilter({ pertanyaan: 'omzet Mawar', intent: 'data_bisnis', daftar: names, hariIni })).toMatchObject({ pilihanPemesan: ['Warung Mawar', 'Kedai Mawar'] });
  });
  it('recognizes a product alias from the database', () => {
    expect(aiRules.findAiFilter({ pertanyaan: 'perkiraan rempah unggulan', intent: 'data_perkiraan', daftar, hariIni })).toMatchObject({ produkId: 'RP' });
  });
  it('recognizes production quantities and units', () => {
    expect(aiRules.findAiFilter({ pertanyaan: 'buat rempah pagi 1.500 sachet', intent: 'data_produksi', daftar, hariIni })).toMatchObject({ produkId: 'RP', jumlah: 1500, unit: 'pcs' });
    expect(aiRules.findAiFilter({ pertanyaan: 'buat kopi rempah 20 kg', intent: 'data_produksi', daftar, hariIni })).toMatchObject({ produkId: 'KR', jumlah: 20, unit: 'kg' });
    expect(aiRules.findAiFilter({ pertanyaan: 'buat rempah pagi 3rb', intent: 'data_produksi', daftar, hariIni })).toMatchObject({ produkId: 'RP', jumlah: 3000, unit: 'pcs' });
  });
  it('recognizes product, customer and city names including a small typo', () => {
    expect(aiRules.findAiFilter({ pertanyaan: 'Kedai Purnama memesan rempah pagi bulan ini', intent: 'data_bisnis', daftar, hariIni })).toMatchObject({ produkId: 'RP', pemesanId: 'p1' });
    expect(aiRules.findAiFilter({ pertanyaan: 'omzet Palembang', intent: 'data_bisnis', daftar, hariIni })).toMatchObject({ area: 'Palembang' });
    expect(aiRules.findAiFilter({ pertanyaan: 'perkiraan rempahh pagi', intent: 'data_perkiraan', daftar, hariIni })).toMatchObject({ produkId: 'RP' });
  });
});

it('removes ingredient names from context keys as well as values', () => {
  expect(aiRules.redactContextNames({ 'BahanRahasia nama': 'BahanRahasia' }, [{ nama: 'BahanRahasia' }])).toEqual({ '[bahan] nama': '[bahan]' });
});

it('redacts recipe names and quantities with alternate punctuation', () => {
  const secrets = [{ nama: 'Jahe merah', jumlah: '1.5' }];
  expect(aiRules.redactRecipeSecrets('Jahe-merah 1,500 gram', secrets)).toBe('[bahan] [takaran] gram');
  expect(aiRules.redactRecipeSecrets('JAHE merah 1.5 gram', secrets)).toBe('[bahan] [takaran] gram');
});
