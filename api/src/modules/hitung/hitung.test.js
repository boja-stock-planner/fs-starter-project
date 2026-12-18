import { describe, it } from 'vitest';

describe('hitung', () => {
  it.todo("Buat `POST /hitung-produksi`: terima daftar sachet, kiloan, dan tanggal mulai bila diisi.");
  it.todo("Periksa minimal satu produk dengan jumlah sah; pastikan jenis, satuan, produk, dan resepnya sesuai.");
  it.todo("Hitung kebutuhan tiap bahan giling dan bahan luar berdasarkan resep serta jumlah yang diminta; hitung kemasan secara terpisah.");
  it.todo("Hitung kebutuhan sebelum/sesudah susut, hari giling dan kemas, serta tanggal selesai dengan memperhatikan hari kerja dan libur.");
  it.todo("Kembalikan peringatan yang tidak menghalangi, misalnya jumlah bukan kelipatan 500, dan pesan jelas jika resep belum ada.");
  it.todo("Kembalikan teks rencana yang dapat disalin ke WhatsApp; hitung ulang dari input yang sama, jangan meminta AI membuat angkanya.");
  it.todo("Uji contoh 1.500 sachet × 5 gram = 7,5 kg bubuk sebelum susut, produk tanpa resep, gabungan sachet/kiloan, libur, dan kapasitas tidak valid.");
});
