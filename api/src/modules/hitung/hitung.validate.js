import { conflict, validationError } from '../../shared/httpError.js';
const PERSEN = 100;
function hasWrongProduct(rows, productMap, jenis) {
  return rows.some(
    (row) =>
      productMap.get(row.produkId)?.jenis !== jenis ||
      !productMap.get(row.produkId)?.aktif,
  );
}
function validateSettings(settings) {
  if (!(
    settings.gilingKgPerHari > 0 &&
    settings.kemasPerHari > 0 &&
    settings.susutGiling >= 0 &&
    settings.susutGiling < PERSEN &&
    settings.hariKerja?.length
  ))
    throw validationError({ pengaturan: 'Periksa isian.' });
}
export function validatePlan(request, { productMap, recipes, settings }) {
  if (
    hasWrongProduct(request.sachet, productMap, 'sachet') ||
    hasWrongProduct(request.kiloan, productMap, 'kiloan')
  )
    throw validationError({ produkId: 'Periksa isian.' });
  const missing = request.sachet
    .filter(
      (row) => !recipes.some((recipe) => recipe.produkId === row.produkId),
    )
    .map((row) => row.produkId);
  if (missing.length)
    throw conflict(
      `Resep ${productMap.get(missing[0]).nama} belum diisi, bahan tidak bisa dihitung.`,
      { produkTanpaResep: missing },
    );
  validateSettings(settings);
}
