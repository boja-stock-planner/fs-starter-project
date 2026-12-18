const GRAM_PER_KG = 1000;
const PERSEN = 100;
export function calculateMaterials({
  sachet,
  kiloan,
  products,
  recipes,
  settings,
}) {
  const materials = new Map();
  for (const row of sachet)
    for (const recipe of recipes.filter(
      (entry) => entry.produkId === row.produkId,
    )) {
      const isPackaging = recipe.nama.toLowerCase().includes('kemasan');
      const key = `${recipe.cara}:${recipe.nama}`;
      const previous = materials.get(key) ?? {
        nama: recipe.nama,
        cara: recipe.cara,
        isPackaging,
        jumlah: 0,
      };
      previous.jumlah += isPackaging
        ? row.qty * recipe.jumlah
        : (row.qty * recipe.jumlah) / GRAM_PER_KG;
      materials.set(key, previous);
    }
  for (const row of kiloan)
    materials.set(`giling:${row.produkId}`, {
      nama: products.get(row.produkId).nama,
      cara: 'giling',
      isPackaging: false,
      jumlah: row.kg + (materials.get(`giling:${row.produkId}`)?.jumlah ?? 0),
    });
  return summarizeMaterials(materials, settings);
}
function summarizeMaterials(materials, settings) {
  const entries = [...materials.values()];
  const giling = entries
    .filter((entry) => entry.cara === 'giling' && !entry.isPackaging)
    .map((entry) => ({
      nama: entry.nama,
      bubukKg: entry.jumlah,
      mentahKg: entry.jumlah / (1 - settings.susutGiling / PERSEN),
    }));
  const luar = entries
    .filter((entry) => entry.cara === 'luar' && !entry.isPackaging)
    .map((entry) => ({ nama: entry.nama, ['kg']: entry.jumlah }));
  const kemasan = entries
    .filter((entry) => entry.isPackaging)
    .map((entry) => ({ nama: entry.nama, jumlah: entry.jumlah }));
  return {
    giling,
    luar,
    kemasan,
    bubukKg: giling.reduce((sum, entry) => sum + entry.bubukKg, 0),
    mentahKg: giling.reduce((sum, entry) => sum + entry.mentahKg, 0),
  };
}
