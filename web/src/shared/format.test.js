import { describe, expect, it } from 'vitest';
import { formatAngka, formatDesimal, formatRupiah, formatRupiahRingkas, formatTanggalRelatif, formatTanggalSingkat, formatInputAngka } from './format.js';

describe('format', () => {
  it('formats numbers and currency like the mockup', () => {
    expect(formatAngka(1500)).toBe('1.500');
    expect(formatDesimal(1.5)).toBe('1,5');
    expect(formatRupiah(2500)).toBe('Rp 2.500');
    expect(formatRupiahRingkas(1500000)).toBe('Rp 1,5 jt');
    expect(formatAngka(null)).toBe('–');
    expect(formatInputAngka(1234.125)).toBe('1.234,125');
    expect(formatTanggalSingkat('2026-12-25')).toBe('25 Des');
  });
  it('labels today, tomorrow and yesterday', () => {
    const hariIni = new Date(2026, 11, 16);
    expect(formatTanggalRelatif(hariIni, hariIni)).toBe('Rabu, 16 Desember 2026 (hari ini)');
    expect(formatTanggalRelatif(new Date(2026, 11, 17), hariIni)).toContain('(besok)');
    expect(formatTanggalRelatif(new Date(2026, 11, 15), hariIni)).toContain('(kemarin)');
  });
});
