import { getTodayWib } from './shared/tanggalWib.js';
import { findPesananKalender } from './modules/pesanan/pesanan.repo.js';
import { findProduksiBulan } from './modules/produksi/produksi.repo.js';
import { findPengaturan } from './modules/pengaturan/pengaturan.repo.js';
import { readPatterns } from './modules/laporan/laporan.service.js';
import { readSaran } from './modules/saran/saran.service.js';

export async function readKalender(db, bulan, now = new Date()) {
  const [produksi, pesanan, pengaturan, pola, rekomendasi] = await Promise.all([
    findProduksiBulan(db, bulan), findPesananKalender(db, bulan), findPengaturan(db), readPatterns(db), readSaran(db, now),
  ]);
  return {
    bulan, tanggal: getTodayWib(now), produksi, pesanan,
    prediksi: pola.filter((pemesan) => pemesan.berikutnya?.startsWith(bulan)).map((pemesan) => ({ pemesanId: pemesan.pemesanId, nama: pemesan.nama, tanggal: pemesan.berikutnya })),
    saran: rekomendasi.data.produk.filter((produk) => produk.perlu > 0 && produk.mulaiPalingLambat?.startsWith(bulan)).map((produk) => ({ produkId: produk.produkId, nama: produk.nama, tanggal: produk.mulaiPalingLambat, perlu: produk.perlu })),
    hariKerja: pengaturan.hariKerja, libur: pengaturan.libur.filter((tanggal) => tanggal.startsWith(bulan)),
  };
}
