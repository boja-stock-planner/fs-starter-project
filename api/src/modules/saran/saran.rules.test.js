import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { calculateSaran } from './saran.rules.js';

const fixture = JSON.parse(readFileSync(new URL('../../../test/fixtures/uji_rumus.json', import.meta.url), 'utf8'));
const kasusSaran = fixture.kasus.filter((kasus) => kasus.perkiraan30 !== undefined);

it('marks the calculation as not implemented', () => {
  expect(() => calculateSaran({})).toThrow('NOT_IMPLEMENTED');
});

describe.skip('rumus saran (hapus .skip saat mulai mengerjakan)', () => {
  it.each(kasusSaran)('$nama', (kasus) => {
    const saran = calculateSaran({ perkiraan30: kasus.perkiraan30, isiGudang: kasus.isi, dalamProses: kasus.dalamProses, pengaturan: fixture.pengaturan });
    expect(saran).toMatchObject(kasus.harapan);
  });
  it('menandai produk tanpa perkiraan sebagai belum', () => {
    expect(calculateSaran({ perkiraan30: null, isiGudang: 300, dalamProses: 0, pengaturan: fixture.pengaturan }).status).toBe('belum');
  });
});
