# Pemeriksaan sementara V1

Chromium, viewport 375 × 812 dan 1280 × 812, locale id-ID, zona Asia/Jakarta, tema light/dark. Aplikasi memakai Vite `dev:mock` dan fixture MSW bawaan; banner mode contoh menambah tinggi 34 px. Screenshot full-page, font ditunggu. Mockup: `docs/ref/beranda-{width}-{theme}.png` yang sudah ada sebelum pekerjaan ini. Dataset dan tanggal aplikasi belum disamakan dengan mockup, sehingga angka dan posisi vertikal isi tidak dapat dibandingkan secara presisi. Tidak ada data produksi. Screenshot aplikasi bernama `v1-{width}-{theme}.png`.

Kerangka: sidebar dihapus, logo, navigasi pil, tombol tema, Tanya AI dan avatar di header. Ringkasan Beranda tetap dari API mock yang sama dan dipindahkan ke slot header. Tabel bersama memakai overflow horizontal. Isi Beranda, pengelompokan saran, KPI dan shortcut adalah lingkup V2.

Belum terbukti: fixture identik dan jam dibekukan, screenshot menu terbuka, breakpoint antara, komponen dasar dan drawer pada empat kombinasi, keyboard lengkap serta logout. Fondasi CSS dan penghapusan style lama belum selesai. Gambar ini belum memenuhi gerbang V0/V1.
