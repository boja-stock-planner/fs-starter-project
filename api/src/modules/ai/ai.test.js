import { describe, it } from 'vitest';

describe('ai', () => {
  it.todo("Siapkan tabel riwayat pertanyaan, jawaban, sumber, status, dan waktu respons; jangan menyimpan kunci layanan di sana.");
  it.todo("Buat `POST /ai/tanya`: periksa panjang pertanyaan, ambil konteks seperlunya melalui backend, panggil FastAPI, dan simpan hasil atau kegagalan sesuai aturan.");
  it.todo("Pastikan resep rahasia dan data yang tidak diperlukan tidak ikut dikirim ke layanan generatif.");
  it.todo("Buat panel Tanya AI yang dapat dibuka dari halaman utama; tambahkan contoh pertanyaan, keadaan mengetik, jawaban, sumber, dan tombol coba lagi.");
  it.todo("Coba pertanyaan valid, luar konteks, terlalu panjang, kuota habis, dan layanan tidak tersedia. Pastikan angka aplikasi tetap dapat dilihat saat AI gagal.");
  it.todo("**FS:** buat `/cara` berisi cara mencoba, arti status, asumsi yang belum dikonfirmasi, dan langkah uji pengguna.");
  it.todo("**FS:** periksa setiap tindakan penting punya keadaan memuat, berhasil, kosong, dan gagal; pastikan label, fokus keyboard, dan tampilan HP dapat digunakan.");
  it.todo("**FS:** pasang frontend, Express, database, dan FastAPI di lingkungan yang dipilih; siapkan konfigurasi rahasia dan alamat yang benar.");
  it.todo("**FS:** isi env produksi dengan nilai **baru** (jangan memakai `JWT_SECRET`, `ML_INTERNAL_KEY`, atau sandi dari lokal). Simpan salinan rahasia di pengelola sandi tim, bukan di chat grup atau repo.");
  it.todo("**FS:** set `DEMO_MODE=true` di deployment publik; tulis username dan sandi demo di README bagian \"Cara mencoba\", lengkap dengan catatan bahwa data direset setiap hari.");
  it.todo("**FS:** buat skrip `npm run seed:demo` (kosongkan tabel transaksi lalu isi ulang data sintetis dalam satu transaksi) dan jadwalkan setiap hari 02.00 WIB lewat Render Cron Job atau GitHub Actions. Uji sekali secara manual; pastikan skrip menolak berjalan jika `DEMO_MODE` bukan `true`.");
  it.todo("**FS:** pastikan HTTPS aktif di semua alamat, `GET /health` bisa diakses tanpa masuk, dan `GET /api/v1/gudang` tanpa masuk menghasilkan `401` di lingkungan produksi.");
  it.todo("**AE + FS:** pastikan FastAPI produksi menolak permintaan tanpa `X-Internal-Key` dan `/docs` FastAPI tidak terbuka bebas (dimatikan atau dikunci). Uji dengan curl langsung ke alamat Render FastAPI.");
  it.todo("**Semua:** lakukan cek rahasia sebelum repo dibuka untuk penilaian: `git log -p | grep -iE \"api[_-]?key|secret|password\"` dan pastikan `.env` serta file Excel asli tidak pernah ter-commit. Jika pernah, ganti kuncinya (menghapus commit saja tidak cukup).");
  it.todo("**FS + AE:** uji layanan lambat/tidur dan pemulihan; pastikan waktu tunggu dan pesan yang diterapkan sesuai kesepakatan, bukan angka yang bertentangan di dokumen lama.");
  it.todo("**Semua:** masuk → unggah riwayat sintetis → lihat perkiraan → hitung rak → lihat saran → hitung bahan dan jadwal → tanya AI di HP.");
  it.todo("**Semua:** ulangi dengan file salah, rak belum dihitung, data kurang, perkiraan gagal diperbarui, dan AI gagal. Catat hasil dan perbaiki hambatan utama.");
  it.todo("**Semua:** muat ulang aplikasi dan periksa data yang seharusnya tersimpan; dokumentasikan keterbatasan serta asumsi yang masih perlu konfirmasi ke Boja.");
});
