import { describe, expect, it } from 'vitest';
import { extractMockEntities } from './mockExtract.rules.js';

const produk = [
  { id: 'RP', nama: 'Jamu Rempah Pagi', alias: ['RP special', 'rempah unggulan'] },
  { id: 'KR', nama: 'Kopi Rempah', alias: [] },
  { id: 'KA', nama: 'Kunyit Asam', alias: [] },
  { id: 'JS', nama: 'Jahe Segar', alias: [] },
];
const pemesan = [
  { id: 'p1', nama: 'Kedai Purnama', area: 'Palembang' },
  { id: 'p2', nama: 'Warung Melati', area: 'Bandung' },
  { id: 'p3', nama: 'Toko Pelangi', area: 'Surabaya' },
  { id: 'p4', nama: 'Kafe Nusantara', area: 'Bogor' },
];
const hariIni = '2026-12-19';

const dateCases = [
  ['omzet hari ini', '2026-12-19', '2026-12-19', 'hari ini'],
  ['nota tadi', '2026-12-19', '2026-12-19', 'tadi'],
  ['omzet kemarin', '2026-12-18', '2026-12-18', 'kemarin'],
  ['nota kmrn', '2026-12-18', '2026-12-18', 'kmrn'],
  ['omzet minggu ini', '2026-12-14', '2026-12-19', 'minggu ini'],
  ['nota pekan ini', '2026-12-14', '2026-12-19', 'pekan ini'],
  ['omzet minggu lalu', '2026-12-07', '2026-12-13', 'minggu lalu'],
  ['nota minggu kmrn', '2026-12-07', '2026-12-13', 'minggu kmrn'],
  ['omzet bulan ini', '2026-12-01', '2026-12-19', 'bulan ini'],
  ['nota bln ini', '2026-12-01', '2026-12-19', 'bln ini'],
  ['omzet bulan lalu', '2026-11-01', '2026-11-30', 'bulan lalu'],
  ['nota bln lalu', '2026-11-01', '2026-11-30', 'bln lalu'],
  ['omzet bulan kemarin', '2026-11-01', '2026-11-30', 'bulan kemarin'],
  ['nota tahun ini', '2026-01-01', '2026-12-19', 'tahun ini'],
  ['omzet tahun lalu', '2025-01-01', '2025-12-31', 'tahun lalu'],
  ['nota 7 hari terakhir', '2026-12-13', '2026-12-19', '7 hari terakhir'],
  ['omzet 2 bulan terakhir', '2026-11-01', '2026-12-19', '2 bulan terakhir'],
  ['omzet Maret 2025', '2025-03-01', '2025-03-31', 'maret 2025'],
  ['omzet Maret', '2026-03-01', '2026-03-31', 'maret'],
  ['perkiraan bulan depan', '2027-01-01', '2027-01-31', 'bulan depan'],
];

describe('extractMockEntities', () => {
  it.each(dateCases.map(([text, dari, sampai, label]) => ({ text, dari, sampai, label })))('extracts period for $text', ({ text, dari, sampai, label }) => {
    const extracted = extractMockEntities({ text, hariIni, produk, pemesan });
    expect(extracted.periode[0]).toEqual({ dari, sampai, label });
  });

  it('returns multiple periods when question compares ranges', () => {
    const extracted = extractMockEntities({ text: 'omzet minggu ini dibanding minggu lalu', hariIni, produk, pemesan });
    expect(extracted.periode).toEqual([
      { dari: '2026-12-14', sampai: '2026-12-19', label: 'minggu ini' },
      { dari: '2026-12-07', sampai: '2026-12-13', label: 'minggu lalu' },
    ]);
  });

  it('returns multiple quantities as a list', () => {
    const extracted = extractMockEntities({ text: '60 kg isi 5 gram per bungkus', hariIni, produk, pemesan });
    expect(extracted.jumlah).toEqual([
      { nilai: 60, satuan: 'kg' },
      { nilai: 5, satuan: 'gram' },
    ]);
    expect(extractMockEntities({ text: 'buat 1.500 sachet dan 3rb', hariIni, produk, pemesan }).jumlah).toEqual([
      { nilai: 1500, satuan: 'sachet' },
      { nilai: 3000, satuan: 'sachet' },
    ]);
  });

  it('detects aliases, cities, and minor typos', () => {
    expect(extractMockEntities({ text: 'perkiraan rempah unggulan', hariIni, produk, pemesan }).produkId).toBe('RP');
    expect(extractMockEntities({ text: 'Kedai Purnama memesan rempahh pagi di Palembang', hariIni, produk, pemesan })).toMatchObject({
      produkId: 'RP',
      pemesanId: 'p1',
      area: 'Palembang',
    });
  });

  it('returns ambigu entries with candidate ids for products and customers', () => {
    const ambiguousProducts = [
      { id: 'A', nama: 'Jamu Kunyit Asam', alias: [] },
      { id: 'B', nama: 'Bubuk Kunyit Asam', alias: [] },
    ];
    const ambiguousCustomers = [
      { id: 'p1', nama: 'Warung Mawar', area: 'Bogor' },
      { id: 'p2', nama: 'Kedai Mawar', area: 'Bandung' },
    ];
    expect(extractMockEntities({ text: 'kunyit asam', hariIni, produk: ambiguousProducts, pemesan: [] })).toMatchObject({
      produkId: null,
      ambigu: [{ jenis: 'produk', kandidat: ['A', 'B'] }],
    });
    expect(extractMockEntities({ text: 'omzet Mawar', hariIni, produk: [], pemesan: ambiguousCustomers })).toMatchObject({
      pemesanId: null,
      ambigu: [{ jenis: 'pemesan', kandidat: ['p1', 'p2'] }],
    });
    expect(extractMockEntities({ text: 'Bubuk Kunyit Asam', hariIni, produk: ambiguousProducts, pemesan: [] })).toMatchObject({
      produkId: 'B',
      ambigu: [],
    });
  });

  it('ignores redaction placeholder collisions while still matching partial names', () => {
    const redactedProducts = [
      { id: 'DU', nama: 'Jamu [bahan]', alias: [] },
      { id: 'CI', nama: 'Jamu [bahan] Asam', alias: [] },
      { id: 'HA', nama: 'Bubuk [bahan] Asam', alias: [] },
    ];
    expect(extractMockEntities({ text: 'Berapa bahan produksi?', hariIni, produk: redactedProducts, pemesan: [] })).toMatchObject({
      produkId: null,
      ambigu: [],
    });
    expect(extractMockEntities({ text: 'Omzet bulan lalu', hariIni, produk: redactedProducts, pemesan: [] })).toMatchObject({
      produkId: null,
      ambigu: [],
    });
    expect(extractMockEntities({ text: 'Bagaimana [bahan] [takaran]?', hariIni, produk: redactedProducts, pemesan: [] })).toMatchObject({
      produkId: null,
      ambigu: [],
    });
    expect(extractMockEntities({ text: 'Bagaimana perkiraan [bahan] asam?', hariIni, produk: redactedProducts, pemesan: [] })).toMatchObject({
      produkId: null,
      ambigu: [{ jenis: 'produk', kandidat: ['CI', 'HA'] }],
    });
  });
});
