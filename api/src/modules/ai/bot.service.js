import { getTodayWib } from '../../shared/tanggalWib.js';
import { buildKonteksProduksi } from './ai.repo.js';

const MAX_RINGKASAN_PRODUK = 5;

function compareByUrgency(first, second) {
  if (first.mulaiDalamHari == null) return second.mulaiDalamHari == null ? 0 : 1;
  if (second.mulaiDalamHari == null) return -1;
  return first.mulaiDalamHari - second.mulaiDalamHari;
}

function formatSummaryLine(produk) {
  const bagian = `${produk.nama} ${produk.perlu}`;
  if (produk.mulaiDalamHari == null) return bagian;
  if (produk.mulaiDalamHari <= 0) return `${bagian} (segera)`;
  return `${bagian} (mulai ≤${produk.mulaiDalamHari} hari)`;
}

function buildSummaryText(saran, tanggal) {
  if (!saran.length) return `Ringkasan ${tanggal}: belum ada data produk.`;
  if (saran.every((row) => row.status === 'belum-hitung')) {
    return `Ringkasan ${tanggal}: hitung isi gudang dulu supaya saran produksi bisa dihitung.`;
  }
  const perluDibuat = saran.filter((row) => row.perlu > 0).sort(compareByUrgency);
  if (!perluDibuat.length) {
    return `Ringkasan ${tanggal}: semua produk aman, belum ada yang perlu dibuat.`;
  }
  const daftar = perluDibuat.slice(0, MAX_RINGKASAN_PRODUK).map(formatSummaryLine).join(', ');
  return `Ringkasan ${tanggal}: ${perluDibuat.length} racikan perlu dibuat (${daftar}).`;
}

export async function readBotSummary(db, now = new Date()) {
  const tanggal = getTodayWib(now);
  const { saran } = await buildKonteksProduksi(db, {});
  const perluDibuat = saran
    .filter((row) => row.perlu > 0)
    .sort(compareByUrgency)
    .map(({ produkId, nama, perlu, status, mulaiDalamHari }) => ({
      produkId,
      nama,
      perlu,
      status,
      mulaiDalamHari,
    }));
  return { tanggal, ringkasan: buildSummaryText(saran, tanggal), perluDibuat };
}
