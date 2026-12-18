import { describe, it } from 'vitest';

describe('tanya-ai', () => {
  it.todo("Siapkan tabel riwayat pertanyaan, jawaban, sumber, status, dan waktu respons; jangan menyimpan kunci layanan di sana.");
  it.todo("Buat `POST /ai/tanya`: periksa panjang pertanyaan, ambil konteks seperlunya melalui backend, panggil FastAPI, dan simpan hasil atau kegagalan sesuai aturan.");
  it.todo("Pastikan resep rahasia dan data yang tidak diperlukan tidak ikut dikirim ke layanan generatif.");
  it.todo("Buat panel Tanya AI yang dapat dibuka dari halaman utama; tambahkan contoh pertanyaan, keadaan mengetik, jawaban, sumber, dan tombol coba lagi.");
  it.todo("Coba pertanyaan valid, luar konteks, terlalu panjang, kuota habis, dan layanan tidak tersedia. Pastikan angka aplikasi tetap dapat dilihat saat AI gagal.");
});
