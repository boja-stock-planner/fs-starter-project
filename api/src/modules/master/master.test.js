import { describe, it } from 'vitest';

describe('master', () => {
  it.todo("Buat `GET /produk`: ambil daftar produk; dukung pilihan jenis bila diperlukan halaman.");
  it.todo("Buat `POST /produk`: tambah produk dengan kode, nama, jenis, dan harga; tolak kode ganda atau isian tidak sah.");
  it.todo("Buat `PATCH /produk/:id`: ubah produk yang ada; perubahan harga tidak boleh mengubah harga pada nota lama.");
  it.todo("Buat `GET /pemesan`, `POST /pemesan`, dan `PATCH /pemesan/:id`: tampilkan, tambah, dan ubah pemesan sesuai format yang disepakati.");
  it.todo("Coba produk tidak ditemukan, kode ganda, harga tidak sah, serta penyimpanan lalu membaca ulang data.");
  it.todo("Buat `GET /bahan` untuk daftar bahan dan cara penanganannya.");
  it.todo("Buat `GET /produk/:id/resep` untuk mengambil resep suatu produk beserta satuannya.");
  it.todo("Buat `PUT /produk/:id/resep` untuk menyimpan resep; periksa produk, bahan, jumlah, satuan, dan alasan perubahan.");
  it.todo("Buat `GET /pengaturan` untuk membaca angka dasar, hari kerja, dan hari libur.");
  it.todo("Buat `PATCH /pengaturan`: periksa batas nilai dan alasan; simpan perubahan beserta catatan sebelum/sesudah dalam satu transaksi.");
  it.todo("Coba resep kosong, bahan tidak dikenal, angka di luar batas, dan perubahan tanpa alasan.");
});
