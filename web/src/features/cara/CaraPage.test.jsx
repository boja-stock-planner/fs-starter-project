import { describe, it } from 'vitest';

describe('cara', () => {
  it.todo("**FS:** buat `/cara` berisi cara mencoba, arti status, asumsi yang belum dikonfirmasi, dan langkah uji pengguna.");
  it.todo("**FS:** periksa setiap tindakan penting punya keadaan memuat, berhasil, kosong, dan gagal; pastikan label, fokus keyboard, dan tampilan HP dapat digunakan.");
  it.todo("**FS:** pasang frontend, Express, database, dan FastAPI di lingkungan yang dipilih; siapkan konfigurasi rahasia dan alamat yang benar.");
  it.todo("**FS:** isi env produksi dengan nilai **baru** (jangan memakai `JWT_SECRET`, `ML_INTERNAL_KEY`, atau sandi dari lokal). Simpan salinan rahasia di pengelola sandi tim, bukan di chat grup atau repo.");
  it.todo("**FS:** set `DEMO_MODE=true` di deployment publik; tulis username dan sandi demo di README bagian \"Cara mencoba\", lengkap dengan catatan bahwa data direset setiap hari.");
  it.todo("**FS:** buat skrip `npm run seed:demo` (kosongkan tabel transaksi lalu isi ulang data sintetis dalam satu transaksi) dan jadwalkan setiap hari 02.00 WIB lewat Render Cron Job atau GitHub Actions. Uji sekali secara manual; pastikan skrip menolak berjalan jika `DEMO_MODE` bukan `true`.");
  it.todo("**FS:** pastikan HTTPS aktif di semua alamat, `GET /health` bisa diakses tanpa masuk, dan `GET /api/v1/gudang` tanpa masuk menghasilkan `401` di lingkungan produksi.");
});
