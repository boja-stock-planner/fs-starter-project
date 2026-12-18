import { describe, it } from 'vitest';

describe('unggah', () => {
  it.todo("Siapkan penyimpanan unggahan, pesanan, dan baris pesanan. Satu nota bisa berisi beberapa produk; simpan harga pada saat nota dicatat.");
  it.todo("Buat `POST /unggahan?mode=pratinjau`: terima CSV/XLSX sesuai format yang disepakati, periksa ukuran, struktur, kolom, produk, satuan, dan isi tiap baris tanpa menyimpan transaksi.");
  it.todo("Tampilkan nomor baris dan alasan masalah; bedakan peringatan dari kesalahan yang membuat file tidak bisa disimpan.");
  it.todo("Buat `POST /unggahan?mode=simpan`: simpan data yang lolos sesuai keputusan tim tentang penanganan kesalahan; simpan hasil unggahan secara konsisten dalam transaksi database.");
  it.todo("Cegah pengunggahan ulang membuat nota/baris yang sama menjadi ganda. Sepakati kunci pengenal yang sesuai dengan format sintetis.");
  it.todo("Setelah simpan berhasil, picu pembaruan perkiraan sesuai kontrak yang disepakati; bila layanan perkiraan gagal, jelaskan statusnya tanpa mengaku unggahan gagal jika sudah tersimpan.");
  it.todo("Buat `GET /unggahan` untuk melihat riwayat dan hasil unggahan.");
  it.todo("Coba file salah format, kolom hilang, produk tidak dikenal, isi tidak valid, file terlalu besar, dan file yang sama diunggah dua kali.");
});
