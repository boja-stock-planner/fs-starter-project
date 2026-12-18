import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { calculateKebutuhanBahan } from './hitung.rules.js';

const fixture = JSON.parse(readFileSync(new URL('../../../test/fixtures/uji_rumus.json', import.meta.url), 'utf8'));
const contoh = fixture.kasus.find((kasus) => kasus.nama === 'hitung bahan contoh');

it('marks the calculation as not implemented', () => {
  expect(() => calculateKebutuhanBahan({})).toThrow('NOT_IMPLEMENTED');
});

describe.skip('rumus hitung bahan (hapus .skip saat mulai mengerjakan)', () => {
  it('menghitung contoh bahan dan hari kerja', () => {
    const kebutuhan = calculateKebutuhanBahan({ jumlahSachet: contoh.jumlah_sachet, porsiGiling: contoh.porsiGiling, pengaturan: fixture.pengaturan });
    expect(kebutuhan.bubukKg).toBe(contoh.harapan.bubukKg);
    expect(kebutuhan.mentahKg).toBeCloseTo(contoh.harapan.mentahKg, 4);
    expect(kebutuhan.hariGiling).toBe(contoh.harapan.hariGiling);
    expect(kebutuhan.hariKemas).toBe(contoh.harapan.hariKemas);
  });
  it('memakai kapasitas giling dan susut dari pengaturan', () => {
    const pengaturan = { ...fixture.pengaturan, gilingKgPerHari: 5, susutGiling: 25 };
    const kebutuhan = calculateKebutuhanBahan({ jumlahSachet: 1500, porsiGiling: 1, pengaturan });
    expect(kebutuhan.mentahKg).toBeCloseTo(10, 4);
    expect(kebutuhan.hariGiling).toBe(2);
  });
});
