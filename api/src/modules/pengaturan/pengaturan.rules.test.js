import { describe, expect, it } from 'vitest';
import { pickChangedPengaturan } from './pengaturan.rules.js';

describe('pickChangedPengaturan', () => {
  it('returns only changed keys', () => {
    expect(
      pickChangedPengaturan({ gilingKgPerHari: 30, susutGiling: 10 }, { gilingKgPerHari: 40 }),
    ).toEqual({ sebelum: { gilingKgPerHari: 30 }, sesudah: { gilingKgPerHari: 40 } });
  });
  it('ignores equal numbers and arrays', () => {
    expect(
      pickChangedPengaturan(
        { gilingKgPerHari: 30, hariKerja: [1, 2, 3] },
        { gilingKgPerHari: 30, hariKerja: [1, 2, 3] },
      ),
    ).toEqual({ sebelum: {}, sesudah: {} });
  });
});
