import { formatPeringatanKelipatan, PERINGATAN_HARI_LIBUR } from './hitung.copy.js';
import { getTodayWib } from '../../shared/tanggalWib.js';
import { calculateJadwal, calculateKebutuhanBahan } from './hitung.rules.js';
import { calculateMaterials } from './hitung.materials.js';
import { validatePlan } from './hitung.validate.js';
import {
  findHitungProducts,
  findHitungRecipes,
  findHitungSettings,
} from './hitung.repo.js';
const KELIPATAN_SACHET = 500;
function createPlanText(request, productMap, jadwal) {
  return [
    `*Rencana produksi ${jadwal.mulai}–${jadwal.selesai}*`,
    ...request.sachet.map(
      (row) => `• ${productMap.get(row.produkId).nama} ${row.qty}`,
    ),
    ...request.kiloan.map(
      (row) => `• ${productMap.get(row.produkId).nama} ${row.kg} kg`,
    ),
  ].join('\n');
}
function buildPlan(request, { productMap, recipes, settings, now }) {
  const materials = calculateMaterials({
    sachet: request.sachet,
    kiloan: request.kiloan,
    products: productMap,
    recipes,
    settings,
  });
  const totalSachet = request.sachet.reduce((sum, row) => sum + row.qty, 0);
  const { hariGiling, hariKemas } = calculateKebutuhanBahan({
    jumlahSachet: totalSachet,
    bubukKg: materials.bubukKg,
    pengaturan: settings,
  });
  const mulai = request.mulai ?? getTodayWib(now);
  const jadwal = calculateJadwal({
    mulai,
    hariGiling,
    hariKemas,
    pengaturan: settings,
  });
  const peringatan = request.sachet
    .filter((row) => row.qty % KELIPATAN_SACHET)
    .map(
      (row) =>
        formatPeringatanKelipatan(productMap.get(row.produkId).nama, row.qty, KELIPATAN_SACHET),
    );
  if (jadwal.mulai !== mulai) peringatan.push(PERINGATAN_HARI_LIBUR);
  return {
    totalSachet,
    ...materials,
    jadwal,
    peringatan,
    teksWa: createPlanText(request, productMap, jadwal),
  };
}
export async function calculatePlan(db, request, now = new Date()) {
  const ids = [
    ...new Set(
      [...request.sachet, ...request.kiloan].map((row) => row.produkId),
    ),
  ];
  const [products, recipes, settings] = await Promise.all([
    findHitungProducts(db, ids),
    findHitungRecipes(db, ids),
    findHitungSettings(db),
  ]);
  const productMap = new Map(products.map((product) => [product.id, product]));
  validatePlan(request, { productMap, recipes, settings });
  return buildPlan(request, { productMap, recipes, settings, now });
}
