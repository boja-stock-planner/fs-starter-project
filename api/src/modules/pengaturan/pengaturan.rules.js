const MAX_PERCENT = 100;
const LAST_WEEKDAY = 6;

export const PENGATURAN_FIELDS = {
  gramPerSachet: { type: 'number', min: 0, exclusive: true },
  kemasPerHari: { type: 'integer', min: 1 },
  masaSimpan: { type: 'integer', min: 1 },
  jarakProduksi: { type: 'integer', min: 1 },
  hariBikin: { type: 'integer', min: 1 },
  gilingKgPerHari: { type: 'number', min: 0, exclusive: true },
  susutGiling: { type: 'number', min: 0, max: MAX_PERCENT, exclusiveMax: true },
  cadangan: { type: 'number', min: 0, max: MAX_PERCENT },
  kirimHari: { type: 'integer', min: 0 },
  hariKerja: { type: 'weekdays', min: 0, max: LAST_WEEKDAY },
  libur: { type: 'dates' },
};

export function pickChangedPengaturan(before, patch) {
  const sebelum = {};
  const sesudah = {};
  for (const [key, value] of Object.entries(patch)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(value)) {
      sebelum[key] = before[key];
      sesudah[key] = value;
    }
  }
  return { sebelum, sesudah };
}
