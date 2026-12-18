const GRAM_PER_KG = 1000;
const PERSEN = 100;
export function calculateKebutuhanBahan({
  jumlahSachet,
  porsiGiling,
  pengaturan,
  bubukKg: bubukDariResep,
}) {
  if (
    pengaturan.gilingKgPerHari <= 0 ||
    pengaturan.kemasPerHari <= 0 ||
    pengaturan.susutGiling < 0 ||
    pengaturan.susutGiling >= PERSEN
  )
    throw new RangeError('Kapasitas atau susut tidak sah.');
  const bubukKg =
    bubukDariResep ??
    (jumlahSachet * pengaturan.gramPerSachet * porsiGiling) / GRAM_PER_KG;
  const mentahKg = bubukKg / (1 - pengaturan.susutGiling / PERSEN);
  return {
    bubukKg,
    mentahKg,
    hariGiling: Math.ceil(mentahKg / pengaturan.gilingKgPerHari),
    hariKemas: Math.ceil(jumlahSachet / pengaturan.kemasPerHari),
  };
}

function isWorkingDay(date, tanggal, pengaturan) {
  return (
    pengaturan.hariKerja.includes(date.getUTCDay()) &&
    !pengaturan.libur.includes(tanggal)
  );
}
function jobsForDay(index, hariGiling, hariKemas) {
  const offset = hariGiling ? 1 : 0;
  const kerja = [];
  if (index < hariGiling) kerja.push('giling');
  if (index >= offset && index < hariKemas + offset) kerja.push('kemas');
  return kerja;
}
export function calculateJadwal({ mulai, hariGiling, hariKemas, pengaturan }) {
  if (!pengaturan.hariKerja.length)
    throw new RangeError('Hari kerja tidak tersedia.');
  const date = new Date(`${mulai}T00:00:00Z`);
  const hari = [];
  const total = Math.max(hariGiling, hariKemas + Number(hariGiling > 0));
  while (hari.length < total) {
    const tanggal = date.toISOString().split('T')[0];
    if (isWorkingDay(date, tanggal, pengaturan))
      hari.push({
        tanggal,
        kerja: jobsForDay(hari.length, hariGiling, hariKemas),
      });
    date.setUTCDate(date.getUTCDate() + 1);
  }
  const selesai = hari.at(-1)?.tanggal ?? mulai;
  const sampai = new Date(`${selesai}T00:00:00Z`);
  sampai.setUTCDate(sampai.getUTCDate() + pengaturan.kirimHari);
  return {
    hariGiling,
    hariKemas,
    mulai: hari[0]?.tanggal ?? mulai,
    selesai,
    sampaiTujuan: sampai.toISOString().split('T')[0],
    hari,
  };
}
