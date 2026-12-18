import { calculateSaran } from './saran.rules.js';
import { findSaranInputs, findSettings } from './saran.repo.js';
const DAY_MS = 86400000;
const PERSEN = 100;
const format = (number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(number);
function explainSaran(row, saran, settings) {
  if (saran.perlu == null) return [];
  return [
    `Perkiraan 30 hari ${format(row.perkiraan30)} → ±${format(saran.perHari)}/hari`,
    `Target aman min(${format(saran.perHari)} × (${settings.jarakProduksi} + ${settings.hariBikin}) × ${format(1 + settings.cadangan / PERSEN)}, ${format(saran.batasSimpan ?? 0)}) = ${format(saran.target)}`,
    `Dikurangi isi gudang ${format(row.isi)} dan produksi ${format(row.dalamProses)} → ${format(saran.perlu)}`,
  ];
}
export async function readSaran(db) {
  const [rows, settings] = await Promise.all([
    findSaranInputs(db),
    findSettings(db),
  ]);
  const now = new Date();
  const produk = rows
    .map((row) => buildSaran(row, settings, now))
    .sort((first, second) =>
      (first.mulaiPalingLambat ?? '9999').localeCompare(
        second.mulaiPalingLambat ?? '9999',
      ),
    );
  const count = produk.filter((row) => row.perlu > 0).length;
  return {
    data: {
      tanggal: now.toISOString().split('T')[0],
      ringkasan: `${count} racikan perlu dibuat`,
      produk,
    },
    meta: {
      perkiraanRun: rows[0]?.forecastWaktu ?? null,
      hitungRakTerakhir: rows.reduce(
        (latest, row) =>
          row.hitungWaktu && (!latest || row.hitungWaktu > latest)
            ? row.hitungWaktu
            : latest,
        null,
      ),
    },
  };
}

function buildSaran(row, settings, now) {
  const saran = calculateSaran({
    perkiraan30: row.perkiraan30,
    isiGudang: row.isi,
    dalamProses: row.dalamProses,
    pengaturan: settings,
  });
  return {
    produkId: row.produkId,
    nama: row.nama,
    isi: row.isi,
    dalamProses: row.dalamProses,
    ...saran,
    mulaiPalingLambat:
      saran.mulaiDalamHari == null
        ? null
        : new Date(now.getTime() + saran.mulaiDalamHari * DAY_MS)
            .toISOString()
            .split('T')[0],
    alasan: {
      perkiraan: row.perkiraan30,
      tren: row.tren,
      langkah: explainSaran(row, saran, settings),
    },
  };
}
