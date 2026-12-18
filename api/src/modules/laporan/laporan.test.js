import { describe, it } from 'vitest';

describe('laporan', () => {
  it.todo("Buat `GET /laporan/ringkasan?dari=...&sampai=...&jenis=...`: hitung indikator dan ringkasan bulanan dari data sintetis sesuai filter.");
  it.todo("Buat `GET /laporan/pola-pemesan`: kembalikan jumlah nota, jarak pesan, dan perkiraan waktu pesan berikutnya; tandai riwayat yang kurang.");
  it.todo("Periksa total terhadap transaksi sintetis, filter tanggal, pemesan tanpa pola, dan kondisi data pembayaran belum tersedia.");
  it.todo("Buat `/laporan` dengan filter rentang tanggal, pilihan sachet/kiloan, indikator, dan grafik bulanan serta pola pemesan.");
  it.todo("Tampilkan kemungkinan pemesan berikutnya di Beranda menggunakan endpoint pola pemesan; jelaskan bahwa waktunya perkiraan.");
  it.todo("Sediakan pesan data kosong dan gagal, serta pastikan grafik dan filter dapat digunakan di HP.");
});
