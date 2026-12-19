import { calculateMaterials } from './hitung.materials.js';
import { calculateJadwal, calculateKebutuhanBahan } from './hitung.rules.js';

export function calculateRencana(request, { productMap, recipes, settings }, mulai) {
  const materials = calculateMaterials({ sachet: request.sachet, kiloan: request.kiloan, products: productMap, recipes, settings });
  const totalSachet = request.sachet.reduce((sum, row) => sum + row.qty, 0);
  const { hariGiling, hariKemas } = calculateKebutuhanBahan({ jumlahSachet: totalSachet, bubukKg: materials.bubukKg, pengaturan: settings });
  const jadwal = calculateJadwal({ mulai, hariGiling, hariKemas, pengaturan: settings });
  return { totalSachet, ...materials, jadwal };
}
