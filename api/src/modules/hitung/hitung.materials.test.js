import { expect, it } from 'vitest';
import { calculateMaterials } from './hitung.materials.js';

it('classifies packaging by cara, independently of its name', () => {
  const materials = calculateMaterials({
    sachet: [{ produkId: 'AL', qty: 1000 }],
    kiloan: [],
    products: new Map(),
    recipes: [
      { produkId: 'AL', nama: 'Kantong teh', cara: 'kemasan', jumlah: 1 },
      {
        produkId: 'AL',
        nama: 'Bahan bernama kemasan',
        cara: 'luar',
        jumlah: 2,
      },
    ],
    settings: { susutGiling: 10 },
  });
  expect(materials.kemasan).toEqual([{ nama: 'Kantong teh', jumlah: 1000 }]);
  expect(materials.luar).toEqual([
    { nama: 'Bahan bernama kemasan', ['kg']: 2 },
  ]);
});
