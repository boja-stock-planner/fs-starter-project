# Laporan MS1

## P1 — Pesanan: catat, daftar, detail

- Menambahkan kontrak OpenAPI untuk daftar, detail, dan pencatatan pesanan; migrasi catatan nota dan penyimpanan kunci idempoten 24 jam.
- Pencatatan memakai transaksi, pengunci nomor dan permintaan, harga produk yang dibekukan, diskon rupiah, dan pemeriksaan stok tanpa menolak pesanan. Daftar mendukung filter, urutan, dan paginasi; detail menampilkan baris serta pembayaran.
- Menambahkan halaman daftar, saringan, formulir, dan detail, serta tes untuk idempotensi, nomor paralel, harga beku, diskon, peringatan stok, validasi, dan alur formulir.
- Keputusan sendiri: tanggal pesan wajib dipilih di formulir; tidak ada default tanggal di sisi browser. Stok yang belum pernah dihitung ditampilkan sebagai belum diketahui.
- RAGU: Lampiran A.11 tidak memuat contoh respons detail `GET /pesanan/{id}`; bentuknya mengikuti kolom dan isi yang diwajibkan checklist. Tampilan daftar seluler memakai komponen kartu responsif proyek dan tidak menampilkan tiga kartu ringkasan pada mockup.
