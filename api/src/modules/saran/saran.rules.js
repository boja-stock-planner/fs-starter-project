const HARI_PER_PERIODE = 30;
const KELIPATAN_SACHET = 500;
const PERSEN = 100;
const BATAS_SEGERA_HARI = 2;
function determineStatus({
  cukupHari,
  masaSimpan,
  perlu,
  mulaiDalamHari,
  dalamProses,
}) {
  if (cukupHari > masaSimpan) return 'lebih';
  if (perlu && mulaiDalamHari <= BATAS_SEGERA_HARI) return 'segera';
  if (perlu) return 'perlu';
  if (dalamProses > 0) return 'rencana';
  return 'aman';
}
function calculateTarget(perHari, batasSimpan, pengaturan) {
  return Math.min(
    perHari *
      (pengaturan.jarakProduksi + pengaturan.hariBikin) *
      (1 + pengaturan.cadangan / PERSEN),
    batasSimpan,
  );
}
function zeroForecast(isiGudang) {
  return {
    perHari: 0,
    target: 0,
    perlu: 0,
    status: isiGudang > 0 ? 'lebih' : 'aman',
  };
}
export function calculateSaran({
  perkiraan30,
  isiGudang,
  dalamProses,
  pengaturan,
}) {
  if (isiGudang == null) return { perlu: null, status: 'belum-hitung' };
  if (perkiraan30 == null) return { perlu: null, status: 'belum' };
  const perHari = perkiraan30 / HARI_PER_PERIODE;
  if (!perHari) return zeroForecast(isiGudang);
  const cukupHari = isiGudang / perHari;
  const batasSimpan = perHari * pengaturan.masaSimpan;
  const target = calculateTarget(perHari, batasSimpan, pengaturan);
  const perlu =
    Math.ceil(
      Math.max(0, target - isiGudang - dalamProses) / KELIPATAN_SACHET,
    ) * KELIPATAN_SACHET;
  const mulaiDalamHari = Math.floor(cukupHari - pengaturan.hariBikin);
  const status = determineStatus({
    cukupHari,
    masaSimpan: pengaturan.masaSimpan,
    perlu,
    mulaiDalamHari,
    dalamProses,
  });
  return {
    perHari,
    cukupHari,
    target,
    batasSimpan,
    perlu,
    mulaiDalamHari,
    status,
  };
}
