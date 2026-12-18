import { getTodayWib } from '../../shared/tanggalWib.js';
import { explainSaran, formatRingkasan } from './saran.copy.js';
import { calculateSaran } from './saran.rules.js';
import { findSaranInputs, findSettings } from './saran.repo.js';
const DAY_MS = 86400000;
function compareDeadline(first, second) {
  if (!first.mulaiPalingLambat) return second.mulaiPalingLambat ? 1 : 0;
  if (!second.mulaiPalingLambat) return -1;
  return first.mulaiPalingLambat.localeCompare(second.mulaiPalingLambat);
}

function findLatestCount(rows) {
  let latest = null;
  for (const row of rows) {
    if (row.hitungWaktu && (!latest || row.hitungWaktu > latest)) {
      latest = row.hitungWaktu;
    }
  }
  return latest;
}
export async function readSaran(db, now = new Date()) {
  const [rows, settings] = await Promise.all([
    findSaranInputs(db),
    findSettings(db),
  ]);
  const produk = rows
    .map((row) => buildSaran(row, settings, now))
    .sort(compareDeadline);
  const count = produk.filter((row) => row.perlu > 0).length;
  return {
    data: {
      tanggal: getTodayWib(now),
      ringkasan: formatRingkasan(count),
      produk,
    },
    meta: {
      perkiraanRun: rows[0]?.forecastWaktu ?? null,
      hitungRakTerakhir: findLatestCount(rows),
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
        : getTodayWib(new Date(now.getTime() + saran.mulaiDalamHari * DAY_MS)),
    alasan: {
      perkiraan: row.perkiraan30,
      tren: row.tren,
      langkah: explainSaran(row, saran, settings),
    },
  };
}
