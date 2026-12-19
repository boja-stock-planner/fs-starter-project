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
