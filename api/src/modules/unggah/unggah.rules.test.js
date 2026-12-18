import { expect, it } from 'vitest';
import { validateRows } from './unggah.rules.js';

const rows = [
  ['No. Pesan', 'Tanggal', 'Nama Pemesan', 'Detail Pesanan', 'Qty', 'Unit', 'Nominal'],
  ['001', '2026-12-16', 'Kedai', 'Racikan', '500', 'pcs', '1000000'],
];
it('does not choose an arbitrary pemesan when names are duplicated', () => {
  const pemesans = [
    { id: 'a', nama: 'Kedai' },
    { id: 'b', nama: 'Kedai' },
  ];
  const produks = [{ id: 'A', nama: 'Racikan', jenis: 'sachet' }];
  expect(() => validateRows({ rows }, pemesans, produks)).toThrow(/pemesan/i);
});
it('does not choose an arbitrary product when names are duplicated', () => {
  const pemesans = [{ id: 'a', nama: 'Kedai' }];
  const produks = [
    { id: 'A', nama: 'Racikan', jenis: 'sachet' },
    { id: 'B', nama: 'Racikan', jenis: 'sachet' },
  ];
  expect(() => validateRows({ rows }, pemesans, produks)).toThrow(/produk/i);
});
it('rejects a price that cannot fit the database integer column', () => {
  const pemesans = [{ id: 'a', kode: '0001' }];
  const produks = [{ id: 'A', jenis: 'sachet' }];
  const cleanRows = [
    ['no_pesan', 'tanggal', 'pemesan_kode', 'produk_id', 'qty', 'unit', 'harga', 'nilai'],
    ['001', '2026-12-16', '0001', 'A', '1', 'pcs', '2147483648', '2147483648'],
  ];
  expect(() => validateRows({ rows: cleanRows }, pemesans, produks)).toThrow(/periksa isian/i);
});
it('preserves the three-digit order number when a spreadsheet cell is numeric', () => {
  const pemesans = [{ id: 'a', nama: 'Kedai' }];
  const produks = [{ id: 'A', nama: 'Racikan', jenis: 'sachet' }];
  const sheetRows = [rows[0], [1, '2026-12-16', 'Kedai', 'Racikan', 500, 'pcs', 1000000]];
  expect(validateRows({ rows: sheetRows }, pemesans, produks).valid[0].no).toBe('001');
});
