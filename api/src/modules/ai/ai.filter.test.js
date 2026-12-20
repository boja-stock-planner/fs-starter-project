import { describe, expect, it } from 'vitest';
import * as aiRules from './ai.rules.js';

const daftar = {
  produk: [
    { id: 'RP', nama: 'Jamu Rempah Pagi', alias: 'RP special;rempah unggulan' },
    { id: 'KA', nama: 'Jamu Kunyit Asam', alias: '' },
    { id: 'ZZ', nama: 'Bubuk Kunyit Asam', alias: '' },
  ],
  pemesan: [
    { id: 'p1', nama: 'Warung Mawar', area: 'Bogor' },
    { id: 'p2', nama: 'Kedai Mawar', area: 'Bandung' },
  ],
};
const hariIni = '2026-12-19';

describe('prepareExtractMaster', () => {
  it('splits alias strings and excludes recipe fields', () => {
    expect(aiRules.prepareExtractMaster(daftar)).toEqual({
      produk: [
        { id: 'RP', nama: 'Jamu Rempah Pagi', alias: ['RP special', 'rempah unggulan'] },
        { id: 'KA', nama: 'Jamu Kunyit Asam', alias: [] },
        { id: 'ZZ', nama: 'Bubuk Kunyit Asam', alias: [] },
      ],
      pemesan: [
        { id: 'p1', nama: 'Warung Mawar', area: 'Bogor' },
        { id: 'p2', nama: 'Kedai Mawar', area: 'Bandung' },
      ],
    });
  });

  it('redacts ingredient names in nama and alias without modifying UUID ids', () => {
    const uuid = '11111111-2222-4000-8000-000000000001';
    const raw = {
      produk: [{ id: 'AL', nama: 'Jamu Jahe Merah', alias: 'jahe merah;unggulan' }],
      pemesan: [{ id: uuid, nama: 'Kedai Jahe Merah', area: 'Bogor' }],
    };
    const secrets = [{ nama: 'Jahe merah', jumlah: '1' }, { nama: 'Kunyit', jumlah: '2' }];
    expect(aiRules.redactExtractMaster(raw, secrets)).toEqual({
      produk: [{ id: 'AL', nama: 'Jamu [bahan]', alias: ['[bahan]', 'unggulan'] }],
      pemesan: [{ id: uuid, nama: 'Kedai [bahan]', area: 'Bogor' }],
    });
  });
});

describe('buildFilterFromExtraction', () => {
  it('uses the first period and stores its label', () => {
    const filter = aiRules.buildFilterFromExtraction(
      {
        produkId: 'RP',
        pemesanId: 'p1',
        area: 'Bogor',
        periode: [
          { dari: '2026-12-14', sampai: '2026-12-19', label: 'minggu ini' },
          { dari: '2026-12-07', sampai: '2026-12-13', label: 'minggu lalu' },
        ],
        jumlah: [{ nilai: 1500, satuan: 'sachet' }],
        ambigu: [],
      },
      { intent: 'data_bisnis', daftar, hariIni },
    );
    expect(filter).toEqual({
      dari: '2026-12-14',
      sampai: '2026-12-19',
      periodeLabel: 'minggu ini',
      produkId: 'RP',
      pemesanId: 'p1',
      area: 'Bogor',
    });
  });

  it('uses the first valid production quantity and rejects invalid sachet counts', () => {
    expect(aiRules.buildFilterFromExtraction(
      { produkId: 'RP', periode: [], jumlah: [{ nilai: 60, satuan: 'kg' }, { nilai: 5, satuan: 'gram' }], ambigu: [] },
      { intent: 'data_produksi', daftar, hariIni },
    )).toMatchObject({ produkId: 'RP', jumlah: 60, unit: 'kg', dari: '2026-12-01', sampai: '2026-12-19' });
    expect(aiRules.buildFilterFromExtraction(
      { produkId: 'RP', periode: [], jumlah: [{ nilai: 1.5, satuan: 'sachet' }], ambigu: [] },
      { intent: 'data_produksi', daftar, hariIni },
    )).not.toHaveProperty('jumlah');
  });

  it('maps ambiguous candidate ids to display names and defaults forecast range', () => {
    expect(aiRules.buildFilterFromExtraction(
      { produkId: 'KA', pemesanId: 'p1', periode: [], jumlah: [], ambigu: [{ jenis: 'produk', kandidat: ['KA', 'ZZ'] }, { jenis: 'pemesan', kandidat: ['p1', 'p2'] }] },
      { intent: 'data_perkiraan', daftar, hariIni },
    )).toEqual({
      dari: '2026-12-19',
      sampai: '2027-01-17',
      pilihanProduk: ['Jamu Kunyit Asam', 'Bubuk Kunyit Asam'],
      pilihanPemesan: ['Warung Mawar', 'Kedai Mawar'],
    });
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
