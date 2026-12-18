# Laporan MVP

## M1 — selesai

- API produk, pemesan, bahan, dan resep serta tab daftar dan resep telah dihubungkan. Tes API memakai PostgreSQL terisolasi; tes halaman menggunakan MSW.
- Perubahan harga tidak mengubah harga pada baris nota. Perubahan master dan resep disimpan bersama catatan dalam transaksi; kode duplikat ditolak.
- RAGU: mockup hanya menampilkan tombol tambah sebagai simulasi dan tidak menjelaskan formulir tambah/ubah. Formulir sederhana mengikuti nama kolom dan pola alasan Pengaturan.
- RAGU: ketentuan umum menyebut perubahan master dicatat, tetapi kontrak POST produk/pemesan tidak menerima alasan sementara `catatan.alasan` wajib. Implementasi mencatat PATCH dan PUT yang memiliki alasan; keputusan pencatatan saat membuat master perlu dikonfirmasi.
- Kontrak OpenAPI ditambah untuk POST/PATCH pemesan dan GET bahan karena operasi yang diminta M1 belum tercantum.
- RAGU: respons pemesan menyertakan `tujuanOngkirId: null` karena kontrak memuat field tersebut tetapi skema belum menyimpan tujuan ongkir.
- RAGU: nama bahan tidak dijamin unik oleh skema. Editor menolak menyimpan pilihan yang ambigu agar tidak memilih ID secara sembarang.
- Pemeriksaan: `npm run check` hijau dengan PostgreSQL tes terisolasi; tab daftar dan resep diperiksa pada 375 px dan 1280 px dalam tema terang dan gelap.

## M2 — selesai

- Unggah CSV dan XLSX menyediakan pratinjau, validasi per baris, penyimpanan transaksional, riwayat, penanganan duplikat, serta pembaruan perkiraan setelah penyimpanan. Ukuran unggahan dibatasi 5 MiB dan ekspansi XLSX 50 MiB.
- Kontrak OpenAPI diperbarui untuk riwayat unggahan yang diminta checklist, batas ekspansi XLSX, dan status pembaruan perkiraan sinkron (`selesai` atau `gagal`). Penyimpanan tetap berhasil bila layanan perkiraan gagal.
- Pemeriksaan: `npm run check` hijau dengan PostgreSQL tes terisolasi. CSV sintetis berisi 2.413 baris berhasil diimpor; tampilan diperiksa pada 375 px dan 1280 px dalam tema terang dan gelap.
- RAGU: data historis tanpa status diisi `baru` dan `belum`, dengan diskon dan ongkir nol serta kurir kosong; sumber tidak menentukan nilai awal.
- RAGU: skema mewajibkan nomor nota unik, sedangkan spesifikasi menyebut kunci gabungan. Nota dengan nomor sama tetapi identitas berbeda dicatat sebagai konflik, tanpa menimpa data.
- RAGU: tanggal teks diterima dalam format ISO dan tanggal Excel diterima sebagai tanggal; nama master yang ambigu ditolak. Sumber tidak menentukan format lain atau cara memilih nama ganda.
- RAGU: mode yang tidak dikirim dianggap `simpan`; seluruh baris tidak valid menghasilkan 422 dengan rincian dan tanpa riwayat unggahan. Batas ekspansi XLSX dipilih untuk membatasi arsip berbahaya.
- RAGU: periode perkiraan dimulai sehari setelah data terakhir dan dihitung sinkron; mockup tidak merinci alur pratinjau dan penyimpanan.

## M4 — selesai

- View `v_isi_gudang` menghitung hitungan rak terbaru per produk dikurangi pesanan terkirim sesudahnya. API menyediakan stok, riwayat, dan hitung rak transaksional; selisih mewajibkan alasan dan dicatat. Halaman menampilkan keadaan belum dihitung, hitungan, kecukupan, dan isian alasan.
- Kontrak OpenAPI ditambah untuk GET riwayat hitung rak karena checklist memintanya tetapi kontrak belum memuatnya.
- RAGU: skema hanya memiliki tanggal pesanan, bukan waktu pengiriman; pengurangan memakai tanggal pesanan sesudah hari hitung. Produksi selesai belum ditambahkan sesuai batas MVP.
- RAGU: kolom `catatan_sistem` wajib diisi walaupun hitung pertama belum mempunyai angka sistem; nilai nol dipakai sebagai catatan awal dan tidak dianggap selisih.
- RAGU: produk tanpa hitung sebelumnya belum memiliki angka isi; perkiraan harian yang tidak tersedia atau nol menghasilkan kecukupan kosong. Produk atau baris duplikat yang tidak sah ditolak.
- Pemeriksaan: tes mencakup hitung pertama dan nol, nilai negatif, produk tidak dikenal, alasan selisih, dan pengurangan kiriman. `npm run check` hijau dengan PostgreSQL tes terisolasi.

## M3 — selesai

- API membaca run perkiraan terakhir dan riwayat produk dari database, memperbarui run melalui klien ML, dan mempertahankan run lama jika layanan gagal. Respons kosong ditolak sebelum penyimpanan; tren dari layanan disimpan dalam migrasi baru.
- Halaman Perkiraan dan tab Kualitas memakai data tersimpan; label contoh tampil saat model `mock`. Pemeriksaan mencakup `ML_UNAVAILABLE`, hasil lama, detail, hasil kosong, dan refresh mock. `npm run check` hijau dengan PostgreSQL tes terisolasi.
- RAGU: skema awal tidak menyimpan penjelasan, nilai uji historis, atau persentase tren per produk. Ketiganya dibiarkan kosong bila tidak tersedia; tren teks dari layanan ditampilkan dengan label yang tersedia di mockup, tanpa mengarang persentase.
- RAGU: kontrak dan checklist tidak merinci keadaan tanpa run, sehingga respons memakai run dan total `null` serta daftar kosong. Status basi memakai tanggal pesanan terbaru dibanding tanggal data model.
- RAGU: tab kualitas tidak memiliki data metrik penggolong dalam kontrak perkiraan, sehingga angka penggolong contoh dari mockup tidak ditampilkan sebagai hasil nyata.

## M5 — selesai

- Rumus saran §3.1 digunakan untuk stok, perkiraan, batas masa simpan, produksi berjalan, dan pembulatan 500. API membaca view stok dan run terakhir serta mengembalikan langkah perhitungan; Beranda menampilkan saran dan tombol Kenapa yang memakai langkah respons.
- Enam kasus saran pada `uji_rumus.json` dan kasus tanpa perkiraan lulus tanpa perubahan fixture. Contoh 3.000/1.000 menghasilkan 1.500. Tes API mencakup rak belum dihitung; `npm run check` hijau dengan PostgreSQL tes terisolasi.
- RAGU: jika perkiraan nol, stok positif diberi status `lebih` dan stok nol `aman`; rumus membagi dengan nol dan tidak menentukan keadaan ini.
- RAGU: tanggal mulai dihitung dalam tanggal UTC karena sumber tidak menetapkan zona waktu perhitungan. Ketika stok atau perkiraan tidak tersedia, jumlah saran tetap kosong.
- RAGU: Beranda belum menampilkan data kemungkinan pesanan karena endpoint pola pesanan merupakan M7; panel menampilkan penjelasan dari mockup tanpa mengarang daftar.
- Pemeriksaan ulang sempat gagal karena tes arsip XLSX M2 melewati timeout 5 detik ketika mesin terbebani; pengulangan `npm run check` berikutnya hijau tanpa perubahan modul M2.

## M6 — selesai

- Perhitungan memakai resep, susut dan kapasitas dari Pengaturan, menghitung bahan, kemasan, hari kerja, libur, dan teks WhatsApp. Halaman menerima perubahan rencana, memperbarui hasil, serta menyediakan salin manual jika clipboard gagal.
- OpenAPI ditambah field `teksWa` karena checklist dan rencana teknis mewajibkannya tetapi contoh kontrak belum mencantumkan field tersebut.
- Seluruh kasus yang sesuai pada `uji_rumus.json` untuk saran dan bahan lulus tanpa mengubah fixture. Tes mencakup perubahan kapasitas, libur, resep kosong, produk salah, dan gabungan sachet/kiloan. `npm run check` hijau dengan PostgreSQL tes terisolasi.
- RAGU: skema bahan hanya memiliki cara `giling`/`luar`, tanpa penanda kemasan; nama yang mengandung `kemasan` diperlakukan sebagai jumlah kemasan, bukan kilogram. Produk kiloan ditambahkan sebagai bubuk sesuai rumus §3.1.
- RAGU: tanggal mulai yang tidak dikirim memakai tanggal UTC hari ini. Peringatan kelipatan 500 dan hari libur tersedia; perbandingan terhadap saran belum ditampilkan karena tidak ada sumber aturan bersama lintas modul untuk peringatan tersebut.

## Ringkasan

- Task selesai: M1, M2, M4, M3, M5, M6.
- Task yang belum dimulai: M7, M8, M9.
- RAGU: formulir tambah/ubah, pencatatan saat membuat master, `tujuanOngkirId`, nama bahan ganda, nilai awal status historis, kunci nota, format tanggal dan nama master ambigu, mode unggahan, penanganan semua baris tidak valid, batas ekspansi XLSX, periode dan alur pembaruan perkiraan, tanggal kirim, catatan sistem awal, kecukupan tanpa perkiraan, detail dan metrik perkiraan yang belum tersedia, keadaan tanpa run, perkiraan nol, zona waktu tanggal mulai, kemungkinan pesanan yang menunggu M7, klasifikasi kemasan, tanggal mulai bawaan, dan peringatan dibanding saran, sebagaimana dirinci pada masing-masing task.
