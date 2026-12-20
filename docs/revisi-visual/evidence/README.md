# Bukti sebelum revisi visual

Diambil 20 Desember 2026 dari aplikasi web lokal pada `/`, sebelum perubahan UI. Empat PNG memakai Chromium, viewport 1280 × 812 dan 375 × 812, tema terang/gelap; screenshot full-page setelah font siap.

API ditiru melalui request interception untuk audit struktur. Payload saran bertanggal 16 Desember 2026 mencakup tiga produk prioritas, dua kelebihan, satu aman, empat direncanakan, dan satu belum dapat diperkirakan. Stok/forecast sintetis; tidak ada data produksi atau secret. API autentikasi juga ditiru, jadi bukti ini tidak membuktikan login nyata.

Data contoh sengaja memunculkan semua kelompok saran untuk menunjukkan bahwa implementasi menaruh seluruh kelompok di satu daftar. Daftar pemesan mendatang masih dihitung berdasarkan waktu runtime aplikasi; capture ini bukan fixture identik dengan mockup untuk pixel-diff atau verifikasi angka.

Tidak ditemukan overflow horizontal halaman pada keempat capture. Tidak ada klaim bahwa layout atau aksesibilitas sudah sesuai; gambar justru mendokumentasikan ketidaksesuaian.

Acuan visual tetap `docs/ref/` dan `mockup/index.html`. Jangan mengganti acuan dengan gambar di folder ini. Rencana lengkap ada pada `docs/superpowers/plans/2026-12-20-revisi-visual-mockup.md`.
