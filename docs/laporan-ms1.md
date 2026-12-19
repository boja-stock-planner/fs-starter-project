# Laporan MS1

## P1 — Pesanan: catat, daftar, detail

- Menambahkan kontrak OpenAPI untuk daftar, detail, dan pencatatan pesanan; migrasi catatan nota dan penyimpanan kunci idempoten 24 jam.
- Pencatatan memakai transaksi, pengunci nomor dan permintaan, harga produk yang dibekukan, diskon rupiah, dan pemeriksaan stok tanpa menolak pesanan. Daftar mendukung filter, urutan, dan paginasi; detail menampilkan baris serta pembayaran.
- Menambahkan halaman daftar, saringan, formulir, dan detail, serta tes untuk idempotensi, nomor paralel, harga beku, diskon, peringatan stok, validasi, dan alur formulir.
- Keputusan sendiri: tanggal pesan wajib dipilih di formulir; tidak ada default tanggal di sisi browser. Stok yang belum pernah dihitung ditampilkan sebagai belum diketahui.
- RAGU: Lampiran A.11 tidak memuat contoh respons detail `GET /pesanan/{id}`; bentuknya mengikuti kolom dan isi yang diwajibkan checklist. Tampilan daftar seluler memakai komponen kartu responsif proyek dan tidak menampilkan tiga kartu ringkasan pada mockup.

## P2 — Koreksi dan batal pesanan

- Menambahkan kontrak koreksi dan pembatalan, validasi alasan, penguncian nota, revisi, serta catatan sebelum/sesudah dalam transaksi yang sama. Nota terkirim atau batal menolak perubahan yang dilarang.
- Koreksi mempertahankan harga yang sudah dibekukan pada baris lama dan menghitung ulang status bayar. Form koreksi dan pembatalan meminta alasan melalui `ReasonDialog`.
- Tes mencakup validasi alasan, audit, revisi, transisi yang dilarang, status bayar, dan kedua aksi di halaman.
- RAGU: untuk produk baru yang ditambahkan lewat API koreksi, harga menggunakan harga produk saat koreksi; Lampiran A.11 tidak merinci harga baris baru. Koreksi yang membuat total lebih rendah dari pembayaran atau diskon ditolak agar nota tetap konsisten.

## P5 — Simpan dan ubah rencana produksi

- Menambahkan kontrak, modul produksi, nomor bulanan yang dikunci dalam transaksi, dan idempotensi. Rencana serta perubahan dihitung dengan rumus bahan dan jadwal yang sama seperti Hitung, lalu perubahan dicatat bersama alasannya.
- Tombol simpan tersedia di Hitung; halaman Produksi menampilkan kalender bulanan, daftar, dan pengubahan rencana. Bulan awal memakai tanggal WIB dari respons saran yang sudah ada.
- Tes mencakup kesamaan jadwal, sachet dan kiloan, pengiriman ulang paralel, nomor paralel, audit perubahan, status, dan alur web.
- RAGU: kolom `produksi_baris.rencana` dan contoh kontrak berbentuk bilangan bulat, sehingga rencana kiloan pecahan belum dapat disimpan; formulir menjelaskan batas ini. Kode produksi tetap saat tanggal rencana diubah, karena dokumen tidak menetapkan penggantian kode.

## P3 — Kirim dan pembayaran

- Menambahkan kontrak pengiriman dan pembayaran, migrasi waktu pergerakan stok serta view hitung rak + produksi selesai − kiriman. Data nota terkirim lama dan seed demo mengisi waktu kirim dari tanggal nota.
- Pengiriman mengunci nota dan produk dalam urutan tetap sebelum memeriksa stok; penghitungan rak memakai pengunci produk yang sama. Pembayaran mengunci nota dan menghitung ulang sisa serta status dalam transaksi.
- Tes dua pengiriman paralel untuk stok yang hanya cukup satu lulus dengan tepat satu 200 dan satu 409; tes juga mencakup nota sebelum hitung rak, produksi selesai, pembayaran bertahap, kelebihan, dan pembayaran paralel. Status pada halaman diperbarui tanpa memuat ulang.
- RAGU: stok kiloan tidak dicek saat kirim karena view gudang dan mockup memang mengecualikan bubuk kiloan. Tanggal kirim dari body divalidasi; waktu pergerakan yang dipakai stok tetap waktu server sesuai keputusan bawaan.

## P6 — Status dan catatan produksi

- Menambahkan kontrak mulai, selesai, batal, dan catatan; catatan operasional disimpan terpisah. Transisi status dikunci, pembatalan dicatat dalam transaksi, dan hasil yang lebih sedikit mewajibkan alasan.
- Produksi selesai memakai pengunci produk yang sama dengan pengiriman dan hitung rak, lalu menambah stok lewat view. Pembacaan produksi dalam proses oleh saran sudah ada dan dipertahankan.
- Tes membuktikan saran turun sesuai rencana, stok naik sebesar hasil jadi, alasan wajib, status tidak sah ditolak, dan catatan/pembatalan tersimpan. Halaman menyediakan aksi status, formulir hasil, serta catatan.
- RAGU: alasan hasil yang berbeda disimpan pada baris produksi dan dicatat sebagai koreksi; catatan bebas tetap terpisah dari audit sesuai keputusan bawaan.

## P4 — Saran isi, cetak nota, dan ekspor

- Menambahkan saran berdasarkan maksimal tiga nota terakhir yang tidak batal, termasuk pembulatan sachet dan kiloan seperti mockup; pemesan baru mendapat penjelasan dan daftar kosong.
- Menambahkan cetak nota dan ekspor Excel mengikuti saringan aktif. Sheet `Dtl_Pesanan` memakai kolom aslinya; keterangan tambahan disimpan dalam arsip agar diskon, ongkir, status, dan pembayaran dapat dipulihkan. Unggah memvalidasi keterangan dan stok serta menolak perubahan pada nota yang sudah ada.
- Tes mencakup saran, pemesan baru, nota lama dan batal, ekspor/unggah ulang ke database transaksi kosong, data seed, ekspor kosong, metadata hilang atau berubah, serta stok tidak cukup. Ekspor dibatasi agar dapat diterima batas unggah yang sama.
- RAGU: bagian metadata arsip tambahan diperlukan karena kolom `Dtl_Pesanan` tidak memuat seluruh informasi nota. Jika aplikasi spreadsheet menghapus atau mengubahnya, unggah menolak file agar informasi tidak hilang; ekspor ulang dari aplikasi diperlukan. File tidak membawa riwayat audit terpisah.
- RAGU: kuantitas kiloan pecahan dapat menghasilkan total pecahan rupiah, sementara nominal pembayaran harus bulat dan dokumen tidak menetapkan pembulatan total; kasus sisa kurang dari satu rupiah belum dapat dilunasi tanpa keputusan pembulatan.

## P7 — Catatan perubahan

- Menambahkan kontrak dan endpoint catatan dengan filter bagian dan paginasi, serta ringkasan perubahan yang dapat dibaca untuk pesanan, produksi, pengaturan, gudang, dan master.
- Halaman Catatan menampilkan waktu WIB, kejadian, rincian, alasan, pelaku, filter, dan navigasi halaman. Tes membuat koreksi pesanan, pembatalan produksi, perubahan pengaturan dan master, serta membuktikan trigger menolak UPDATE dan DELETE.
- RAGU: bagian master lama disajikan sebagai Produk, Pemesan, atau Resep dan Gudang sebagai Isi gudang agar filter mengikuti istilah antarmuka; nilai aslinya tetap di database.

## P8 — Laporan tambahan

- Menambahkan kontrak dan endpoint produk teratas dan pilihan ritme produksi; keduanya mengikuti rentang tanggal dan jenis laporan tanpa mencampur sachet dan kiloan.
- Halaman menampilkan produk terbanyak serta pilihan frekuensi, jumlah per produksi, waktu kemas dan perkiraan tunggu. Tes memeriksa hasil berdasarkan data riil, saringan tanggal dan jenis, serta keadaan kosong.
- RAGU: Lampiran A tidak menetapkan bentuk respons. Ritme memakai rata-rata pesanan per 30 hari dalam rentang filter; jika batas tidak diisi, tanggal nota pertama atau terakhir menjadi batas. Ini ukuran riwayat, bukan perkiraan model pada mockup. Waktu kemas, umur, dan rekomendasi kiloan dikosongkan karena pengaturan tersebut khusus sachet.

## P9 — Audit akhir MS1

- Memeriksa seluruh endpoint POST, PATCH, dan PUT dengan tes 400 untuk body salah bentuk; endpoint tanpa body memakai validasi Joi yang sama, termasuk keluar, refresh perkiraan, dan kolom multipart unggahan.
- Menambah contoh nota belum dikirim/belum dibayar dan nota terkirim/dibayar sebagian, serta contoh produksi selesai di samping rencana dan produksi berjalan. Seed memakai tanggal WIB bersama dan mengosongkan kunci idempotensi lama saat dataset demo diganti.
- Tes Playwright menjalankan alur lengkap lewat antarmuka, mengoreksi nota dengan alasan, lalu memeriksa isi gudang bertambah hasil produksi dikurangi jumlah yang dikirim dan alasan koreksi muncul di Catatan. Seluruh lima tes E2E lulus.
- RAGU: contoh nota dan produksi ditambahkan pada perintah `seed:demo`; pemanggilan fungsi dasar seed oleh tes referensi tetap memakai data sintetis asli agar angka pembanding tidak berubah.
