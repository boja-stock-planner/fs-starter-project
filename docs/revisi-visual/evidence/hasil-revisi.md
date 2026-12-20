# Bukti revisi visual

Acuan: `fs/mockup/index.html` dan screenshot yang sudah ada di `docs/ref/`. Hasil: `actual/{halaman}-{lebar}-{tema}.png`. Ukuran viewport 375 × 812 dan 1280 × 812, Chromium, locale `id-ID`, zona `Asia/Jakarta`, tanggal browser 16 Desember 2026. `captureVisualApp.js` menunggu font dan jaringan, memeriksa judul agar screenshot login tidak disalahartikan sebagai halaman tujuan, dan menyimpan pula `akun-open-*` serta `ai-open-*`.

Aplikasi memakai MSW contoh dan beberapa endpoint kosong yang ditiru oleh harness. Data aplikasi dan mockup belum identik; banner “Mode data contoh” menambah tinggi halaman. Karena itu screenshot ini membuktikan susunan dan keadaan visual yang dirender, bukan perbandingan angka atau pixel-diff yang setara. Mockup utama dan referensi yang sudah ada tidak diubah. Data dan resep untuk capture adalah contoh, bukan data produksi.

| Acuan | Hasil aplikasi | Sumber |
| --- | --- | --- |
| Beranda, KPI, saran, pola, ritme | `actual/beranda-*` | saran-produksi, pola-pemesan, ritme-produksi, kalender |
| Pesanan dan nota | `actual/pesanan-*` | pesanan dan ringkasan global |
| Kalender produksi | `actual/produksi-*` | produksi dan kalender bulan tanpa paginasi |
| Hitung dan isi gudang | `actual/hitung-*`, `actual/gudang-*` | hitung-produksi, gudang dan saran-produksi |
| Perkiraan dan laporan | `actual/perkiraan-*`, `actual/pola-*` | perkiraan, laporan dan pola pemesan |
| Lima tab Pengaturan | `actual/pengaturan-{angka,daftar,resep,unggah,kualitas}-*` | pengaturan, master, unggah dan kualitas |
| Catatan, Cara, Masuk | `actual/{catatan,cara,masuk}-*` | catatan dan autentikasi |
| Menu dan Tanya AI terbuka | `actual/{akun,ai}-open-*` | navigasi dan API AI |

Selisih yang masih ada: fixture screenshot belum disamakan dengan mockup; respons contoh tidak memiliki semua transaksi, riwayat grafik, dan ritme yang terlihat di acuan. Beberapa rincian bahan, batas kirim, status produksi di gudang, metrik pembanding model/F1 dan jumlah nota pada daftar master belum tersedia dari kontrak API. Tampilan memakai dash atau keterangan alih-alih mengarang nilai. Beranda belum memuat pengingat hitung rak lama atau seluruh pesanan belum dikirim di luar jendela kalender yang dibaca. Mini-grafik pada kartu perkiraan belum ada karena respons daftar tidak memuat riwayat; grafik detail menggunakan riwayat yang tersedia. Kesamaan pixel dan semua state interaktif belum dibuktikan.
