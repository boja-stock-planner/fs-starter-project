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
