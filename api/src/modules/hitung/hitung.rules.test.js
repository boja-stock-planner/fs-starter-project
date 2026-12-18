import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { calculateJadwal, calculateKebutuhanBahan } from './hitung.rules.js';

const fixture = JSON.parse(
  readFileSync(
    new URL('../../../test/fixtures/uji_rumus.json', import.meta.url),
    'utf8',
  ),
);
const contoh = fixture.kasus.find(
  (kasus) => kasus.nama === 'hitung bahan contoh',
);

describe('rumus hitung bahan (hapus .skip saat mulai mengerjakan)', () => {
  it('menghitung contoh bahan dan hari kerja', () => {
    const kebutuhan = calculateKebutuhanBahan({
      jumlahSachet: contoh.jumlah_sachet,
      porsiGiling: contoh.porsiGiling,
      pengaturan: fixture.pengaturan,
    });
    expect(kebutuhan.bubukKg).toBe(contoh.harapan.bubukKg);
    expect(kebutuhan.mentahKg).toBeCloseTo(contoh.harapan.mentahKg, 4);
    expect(kebutuhan.hariGiling).toBe(contoh.harapan.hariGiling);
    expect(kebutuhan.hariKemas).toBe(contoh.harapan.hariKemas);
  });
  it('memakai kapasitas giling dan susut dari pengaturan', () => {
    const pengaturan = {
      ...fixture.pengaturan,
      gilingKgPerHari: 5,
      susutGiling: 25,
    };
    const kebutuhan = calculateKebutuhanBahan({
      jumlahSachet: 1500,
      porsiGiling: 1,
      pengaturan,
    });
    expect(kebutuhan.mentahKg).toBeCloseTo(10, 4);
    expect(kebutuhan.hariGiling).toBe(2);
  });
});

it('skips non-working days and holidays when scheduling', () => {
  const jadwal = calculateJadwal({
    mulai: '2026-12-17',
    hariGiling: 1,
    hariKemas: 2,
    pengaturan: {
      hariKerja: [1, 2, 3, 4, 5, 6],
      libur: ['2026-12-18'],
      kirimHari: 14,
    },
  });
  expect(jadwal.selesai).toBe('2026-12-21');
  expect(jadwal.hari.map((hari) => hari.tanggal)).toEqual([
    '2026-12-17',
    '2026-12-19',
    '2026-12-21',
  ]);
});
