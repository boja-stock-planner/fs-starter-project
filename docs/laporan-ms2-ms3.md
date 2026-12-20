# Laporan MS2 dan MS3

## A1 — Kontrak dan mock intent

- Memperbarui Lampiran A.14 sesuai respons `/classify` yang sudah ada pada `ae/jamu-intent/scratch_api.py` dan `classify_logic.py`: `intent`, `skor`, `model`, `aksi`, dan `pilihan`.
- Menambahkan skenario mock `ambigu` dan `resep` serta validasi konfigurasinya. Tes baru semula gagal dan kemudian lulus.
- Keputusan: mengikuti bentuk AE yang mengirim dua pilihan tanpa skor kedua; tidak menambahkan `kandidat` yang tidak ada di respons AE.
- RAGU: `/ask` belum tersedia di AE sehingga kontraknya belum dikonfirmasi AE. Skor kedua tidak tersedia untuk memeriksa selisih 0,15 secara mandiri; perlu kesepakatan AE untuk A4.
- RAGU: diff A.14 belum dikirim ke AE karena tidak tersedia tujuan atau kanal komunikasi dalam instruksi.
- Pemeriksaan: `npm run check` lulus (API 176 tes; web 83 tes, 3 todo yang sudah ada). Pemeriksaan pertama dalam sandbox gagal karena akses localhost dan proses anak dibatasi; pemeriksaan ulang dengan akses lokal lulus.

Koordinasi A1: pemilik AE mengonfirmasi bahwa ia sendiri yang menangani AE, sehingga pekerjaan FS dilanjutkan.

## A2 — Konteks per intent

- Menambahkan pengenalan produk, alias, pemesan, kota, rentang waktu WIB, dan jumlah produksi; filter disimpan pada riwayat. Nama yang ambigu menghasilkan pilihan tanpa memanggil `/ask`.
- Menambahkan konteks terpisah untuk produksi, perkiraan, dan bisnis. Rumus saran dan pola pemesan dipakai bersama dengan modul asal. Perkiraan disaring berdasarkan periode run; maksimal 20 nota dikirim tanpa nomor telepon.
- Menambahkan 20 kasus tabel dengan beragam nama dan waktu, tes basis data, dan tes yang memeriksa nama bahan serta jumlah resep tidak dikirim ke ML. Nama bahan juga disamarkan jika beririsan dengan nama produk.
- Keputusan: alias disimpan pada kolom `produk.alias`, diisi dari data sintetis yang tersedia. Jawaban yang meminta klarifikasi nama mengirim daftar `pilihan` berupa teks; tampilan tombol menyusul pada A4.
- RAGU: daftar faktor perkiraan dikirim kosong karena basis data saat ini belum mempunyai data faktor. Nilai forecast adalah total satu jendela 30 hari; ketika rentang yang ditanya beririsan sebagian, periode asli disertakan dan tidak diprorata.
- RAGU: tes awal `pagii` tidak cocok karena `pagi` hanya empat huruf, sedangkan toleransi salah ketik berlaku untuk kata minimal lima huruf; kasus tes diganti menjadi `rempahh`.
- Pengujian tambahan: error dari klien ML yang berisi contoh nama dan jumlah resep tidak masuk ke log; pesan error tak terduga diganti dengan pesan umum sebelum dicatat.
- Riwayat menyamarkan nama bahan dan nilai takaran yang terdeteksi agar isi resep tidak tersimpan sebagai log; filter yang sudah dikenali tetap dicatat ketika layanan ML gagal. Konsekuensinya, teks riwayat dapat berbeda dari pertanyaan asli bila angkanya sama dengan takaran resep.
- RAGU: penyamaran bahan dan takaran pada pertanyaan yang dikirim ke klasifikasi dapat memengaruhi akurasi model AE; ini dipilih untuk menjaga kerahasiaan resep.
- Pemeriksaan: `npm run check` lulus (API 218 tes; web 83 tes, 3 todo yang sudah ada).

## A3 — Resep tanpa LLM

- Menjawab `data_resep` langsung dari `resep_bahan` dengan status `template` dan sumber `resep`, tanpa memanggil `/ask`. Jika produk belum dikenali, aplikasi meminta nama produk.
- Tes awal gagal, lalu lulus: bahan dan takaran tampil di jawaban untuk owner, tetapi tidak masuk ke klasifikasi ML maupun riwayat.
- Keputusan: bahan kemasan tidak ditampilkan sebagai komposisi; satuan mengikuti jenis produk, `g/sachet` atau `kg/kg`.
- RAGU: format jawaban resep memakai daftar seluruh bahan karena pertanyaan per bahan atau perbandingan belum mempunyai aturan penyaringan khusus.
- Pemeriksaan: `npm run check` lulus (API 219 tes; web 83 tes, 3 todo yang sudah ada).

## A4 — Tanya balik intent ambigu

- Menambahkan `intent` opsional pada kontrak permintaan dan validasi enam intent. Klasifikasi ambigu atau skor di bawah 0,60 menghasilkan tombol tanpa `/ask`; pilihan mengirim ulang pertanyaan dan intent serta menyimpan kedua langkah di riwayat.
- Tes API dan web semula gagal lalu lulus. Tes API juga memeriksa isi resep tidak dikirim ke ML dan intent `luar` ditolak tanpa model jawaban.
- Keputusan: mengikuti `aksi` dan `pilihan` respons AE untuk mendeteksi selisih skor karena skor kandidat kedua tidak tersedia. Skor normal mock disesuaikan menjadi 0,91; skenario ambigu tetap 0,5.
- RAGU: selisih 0,15 tidak dapat diperiksa ulang di Express dengan kontrak AE sekarang; keputusan tersebut bergantung pada `aksi` dari AE.
- Pemeriksaan: `npm run check` lulus (API 221 tes; web 84 tes, 3 todo yang sudah ada).

## A5 — Riwayat dan sumber

- Menambahkan `GET /ai/riwayat` dengan paginasi bersama, urutan terbaru, dan metadata; panel menampilkan golongan, sumber, tab riwayat, navigasi halaman, keadaan kosong, dan keadaan gagal.
- Tes awal gagal lalu lulus untuk paginasi, persistensi setelah panel dibuat ulang, sumber SOP, keadaan kosong/gagal, dan isi resep yang tetap tidak dikirim ke ML atau disimpan dalam riwayat.
- Keputusan: mock SOP memakai judul contoh `Panduan koreksi nota`; jika respons data tidak menyebut sumber, Express memakai nama konteks yang benar-benar dikirim.
- RAGU: judul SOP pada mock adalah contoh, bukan dokumen RAG AE yang sudah dikonfirmasi.
- Pengujian privasi tambahan menemukan takaran resep dapat muncul sebagai angka di filter riwayat atau hasil hitung. Keduanya kini disamarkan sebelum disimpan atau dikirim ke ML, dengan tes regresi yang semula gagal.
- RAGU: angka konteks yang kebetulan sama dengan takaran resep juga disamarkan; penjelasan AI dapat kehilangan sebagian angka untuk menjaga kerahasiaan.
- Pemeriksaan: `npm run check` lulus setelah satu perbaikan penanda penyamaran (API 226 tes; web 87 tes, 3 todo yang sudah ada).

## A6 — Integrasi FastAPI lokal

- Menjalankan `scratch_api:app` dari virtualenv AE pada localhost dengan kunci sementara, `CLASSIFY_POLICY=document`, dan fallback LLM dimatikan. Menguji enam pertanyaan lewat Express, kemudian mengulang tiap pertanyaan dengan intent dipilih; database yang digunakan adalah database tes.
- Hasil: `/classify` memberi HTTP 200. `data_resep` menghasilkan HTTP 200 `template` dari Express; `luar` HTTP 200 `ditolak`. Pertanyaan perkiraan pada klasifikasi awal menghasilkan `tanya_balik`.
- `data_produksi`, `data_perkiraan`, `data_bisnis`, dan `cara_sop` yang dipilih menghasilkan HTTP 503 `ML_UNAVAILABLE` di Express karena server AE menjawab `POST /ask` dengan HTTP 404. Tidak ada kode FS atau kontrak yang diubah untuk menyembunyikan ketidakcocokan ini.
- RAGU: integrasi jawaban empat intent dan RAG belum dapat dinyatakan lulus sampai AE menyediakan `/ask` sesuai Lampiran A.14. Server uji sudah dimatikan.
- Pemeriksaan: `npm run check` lulus (API 226 tes; web 87 tes, 3 todo yang sudah ada).

## B5 — Aksesibilitas dan HP

- Menambahkan audit `@axe-core/playwright` untuk masuk, beranda, hitung, gudang, pesanan, form pesanan, dan panel Tanya AI pada lebar 375 px dalam tema terang dan gelap; pelanggaran `serious`/`critical`, scroll horizontal, dan target di bawah 44 × 44 px menggagalkan tes.
- Memperbesar target interaksi pada layar kecil. Tes kontras fokus menemukan rasio 1,97:1 pada tema terang; indikator diganti dengan warna merek yang memenuhi batas 3:1 pada permukaan yang diuji. Tes keyboard mencatat pesanan dari awal hingga tersimpan.
- Pemeriksaan: `npm run test:e2e` lulus 8 tes, termasuk audit kedua tema dan navigasi keyboard. Pemeriksaan kode alur utama tidak menemukan aksi `onClick` pada elemen noninteraktif.
- Temuan manual yang belum diperiksa: RAGU: perilaku dengan pembaca layar dan perangkat sentuh fisik belum diuji; pengujian dilakukan di Chromium dengan viewport 375 px.
- Pemeriksaan: `npm run check` lulus (API 226 tes; web 87 tes, 3 todo yang sudah ada).

## B1 — Tujuan ongkir pemesan

- Menambahkan migrasi ID/nama tujuan pemesan dan `asalOngkirId`, pencarian tujuan lewat `ongkirClient`, serta input pencarian pada form pemesan dan angka dasar. Perubahan pengaturan dan pemesan tetap dicatat dengan alasan.
- Mode HTTP dengan `ONGKIR_API_KEY` kosong menonaktifkan pencarian; pemesan tetap dapat disimpan tanpa tujuan. Mode mock memakai data sintetis dan tidak memanggil penyedia. Pengujian API, web, dan browser mencakup kondisi kunci kosong, pilihan tujuan/asal, validasi pasangan ID/nama, dan catatan perubahan.
- Keputusan: ID lokasi disimpan sebagai teks, dan ID serta nama tujuan harus dikirim berpasangan. Asal memiliki input ID dan pencarian lokasi. Endpoint nyata mengikuti [dokumentasi pencarian lokasi RajaOngkir](https://rajaongkir.com/docs/shipping-cost/endpoint-rajaongkir-for-search-base/search-destination-rajaongkir).
- RAGU: integrasi penyedia nyata belum diverifikasi karena tidak memakai akun atau API key asli sesuai instruksi. Dokumentasi penyedia menyebut POST di uraian tetapi contoh dan daftar endpoint memakai GET; implementasi mengikuti contoh GET.
- Pemeriksaan pertama `npm run check` gagal karena tes ekspor-impor seluruh seed melewati batas 5 detik; pengulangan tes tersebut secara terpisah lulus. Pemeriksaan penuh diulang.
- Pemeriksaan ulang: `npm run check` lulus (API 232 tes; web 91 tes, 3 todo yang sudah ada).

## B2 — Cek ongkir di form pesanan

- Menambahkan perhitungan berat dari baris produk di backend, pengecekan tarif melalui `ongkirClient`, cache 24 jam dengan penguncian untuk permintaan bersamaan, serta pilihan tarif dan isian manual di form pesanan. Nominal yang dipilih tetap tersimpan pada nota.
- Keputusan: endpoint `POST /ongkir/berat` menghitung berat agar kontrak `GET /ongkir` yang sudah ditentukan tetap memakai `beratGram`. Mode HTTP tanpa API key tetap nonaktif meski ada tarif dalam cache.
- Tes ditulis dan diamati gagal sebelum implementasi; mencakup berat, tujuan kosong, cache dan kedaluwarsa, permintaan bersamaan, kunci salah, kuota habis, nominal nota, dan ongkir manual. Seluruh panggilan penyedia memakai mock; jaringan penyedia diblokir pada tes API.
- RAGU: berat 12 gram per sachet termasuk kemasan adalah asumsi yang perlu dikonfirmasi, dan dicantumkan di halaman Cara mencoba. Integrasi tarif penyedia nyata belum diverifikasi sesuai larangan memakai API key asli.
- Pemeriksaan: `npm run check` lulus (API 239 tes; web 94 tes, 3 todo yang sudah ada).

## B3 — Resi dan lacak

- Menambahkan kolom resi dan hasil pelacakan, endpoint pencatatan resi untuk nota yang sudah dikirim, serta pelacakan dengan status ternormalisasi. Cache berlaku tiga jam dan tidak memanggil penyedia lagi setelah terkirim; mengganti resi menghapus cache lama.
- Form pengiriman menerima resi opsional; detail nota dapat menyimpan atau memperbaiki resi, mengecek posisi paket, dan menampilkan waktu pembaruan serta pesan kegagalan. Jika penyimpanan resi gagal setelah pengiriman, resi dapat dicoba lagi di detail nota.
- Tes awal API dan web gagal sebelum implementasi. Tes menggunakan mock ongkir dan memblokir jaringan penyedia; mencakup resi salah, hasil lama tetap tersimpan, cache, paket terkirim, dan normalisasi status.
- RAGU: [dokumentasi pelacakan RajaOngkir](https://rajaongkir.com/docs/shipping-cost/tracking) menyebut lima digit nomor penerima diperlukan untuk sebagian kurir termasuk JNE; kontrak proyek tidak menyediakan nomor tersebut. Integrasi penyedia nyata belum diuji sesuai instruksi, sehingga kebutuhan ini perlu dikonfirmasi sebelum digunakan.
- Pemeriksaan pertama `npm run check` gagal karena migrasi belum memiliki rollback; bagian down ditambahkan. Pemeriksaan ulang berikutnya dihentikan setelah ada kegagalan karena tes database lain berjalan bersamaan dan perubahan tes cache masih berlangsung; tes terarah kemudian lulus secara terpisah.
- Pemeriksaan akhir: `npm run check` lulus (API 248 tes; web 97 tes, 3 todo yang sudah ada).

## B4 — Jalur internal bot Telegram

- Menambahkan autentikasi `X-Bot-Key` dan `X-Telegram-Chat-Id` sebagai alternatif sesi hanya untuk `POST /ai/tanya` dan `GET /saran-produksi`. Kunci opsional dibaca dari `BOT_INTERNAL_KEY`, minimal 32 karakter jika diisi, dan dibandingkan dengan operasi waktu-konstan.
- Identitas riwayat dibentuk dari header chat yang tervalidasi (`telegram:<chat_id>`); bot dengan kunci benar ditolak `403` pada route tulis lain. `requireRole` hanya memblokir bot dan tidak menambah tabel akun atau sistem peran. Rate limit AI tetap berlaku.
- Tes ditulis terlebih dahulu dan diamati gagal; kemudian lulus untuk kunci tidak ada/salah, chat tidak valid, riwayat, akses saran, larangan tulis, konfigurasi, dan batas permintaan AI.
- Keputusan: kunci bot kosong menonaktifkan akses bot agar instalasi lama tetap dapat berjalan; ID chat dibatasi ke bilangan desimal bertanda opsional. Pembatasan daftar chat dan webhook tetap menjadi tanggung jawab bot AE sesuai K13.
- RAGU: belum ada pengujian dengan bot Telegram AE yang sesungguhnya; pengujian memakai permintaan internal sintetis tanpa secret asli.
- Pemeriksaan: `npm run check` lulus (API 252 tes; web 97 tes, 3 todo yang sudah ada).
- Pemeriksaan browser akhir: `npm run test:e2e` lulus 9 tes, termasuk audit aksesibilitas tema terang/gelap dan alur keyboard.
