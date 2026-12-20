# Spec MS1 FS: urutan task untuk agen

Mulai **setelah semua task di `spec-mvp.md` selesai**. Cara kerja, Definition of done, dan aturan di `spec-mvp.md` berlaku penuh di sini. Dokumen ini hanya menambahkan task MS1.

Keputusan dasar (18 Des 2026): pesanan **dicatat di aplikasi**. Unggah Excel (M2) tetap ada untuk memasukkan riwayat awal.

| Hal | Sumber |
|---|---|
| Contoh request/response/error | `rencana-teknis.md` Lampiran A.11 (Pesanan), A.12 (Produksi), A.13 (Catatan) |
| Aturan data | `rencana-teknis.md` §2.3: tidak ada DELETE, alasan wajib, catatan append-only, harga dibekukan, isi gudang dihitung |
| Butir uji | `checklist-pengembangan.md` MS1 1, MS1 2, MS1 3 (bagian FS) |
| Tampilan & teks | `docs/ref/pesanan-*`, `produksi-*`, `catatan-*`; fungsi `pagePesanan()`, `pageProduksi()`, `pageCatatan()` di `mockup/index.html` |

## Keadaan awal

Tabel `pesanan`, `pesanan_baris`, `pembayaran`, `produksi`, `produksi_baris`, dan `catatan` sudah ada di `001_skema_awal.sql`. View `v_isi_gudang` dibuat di M4. Modul API `pesanan`, `produksi`, `catatan` **belum ada**: buat dengan `npm run make:module -w api -- <nama>`. Fitur web `pesanan`, `produksi`, `catatan` sudah punya folder kerangka.

Setiap task MS1 dimulai dengan menambahkan endpoint-nya ke `openapi.yaml`, disalin dari Lampiran A. Kontrak ditulis dulu, baru implementasi.

## Keputusan bawaan

Pakai keputusan di bawah kecuali tim mengubahnya. Kalau diubah, perbarui tabel ini.

| Hal | Keputusan |
|---|---|
| Nomor nota | 3 digit, berurutan dari nomor angka terbesar yang ada (`030` → `031`). Diambil di dalam transaksi yang mengunci urutan (`pg_advisory_xact_lock`), sehingga dua pencatatan bersamaan tidak pernah mendapat nomor sama. `UNIQUE (no)` tetap menjadi pengaman terakhir |
| Kode produksi | `PR-<yymm>-<urutan dalam bulan>`, contoh `PR-2612-3`, dengan cara penguncian yang sama |
| Cegah kirim ganda | Header `Idempotency-Key` wajib di `POST /pesanan` dan `POST /produksi`. Tabel baru `permintaan_idempoten (akun_id text, kunci text, endpoint text, respons jsonb, waktu timestamptz, PRIMARY KEY (akun_id, kunci))`. Kunci yang sama dari akun yang sama → kembalikan respons tersimpan, tanpa membuat data baru. Simpan 24 jam. `akun_id` dari `req.user.sub` supaya tetap benar saat akun lebih dari satu |
| Waktu masuk/keluar stok | `v_isi_gudang` dari M4 membandingkan `pesanan.tanggal` (tanggal **pesan**) dengan waktu hitung rak. Itu salah begitu pesanan bisa antre. Migrasi P3 menambah `pesanan.dikirim_pada timestamptz` dan `produksi.selesai_pada timestamptz` (diisi `now()` saat aksi, bukan dari body). View membandingkan keduanya dengan `hitung_rak.waktu` (timestamp lawan timestamp). Untuk data hasil unggah M2 yang berstatus `dikirim`, isi `dikirim_pada = tanggal` lewat migrasi data |
| Diskon | Body menerima `{ nilai, satuan: "%" \| "rp" }`. Kolom `pesanan.diskon` tetap menyimpan **rupiah** hasil hitung, dibulatkan ke bawah. Persen hanya ada di form |
| Catatan nota | Tambah kolom `pesanan.catatan text` (keterangan bebas dari admin, bukan audit log) |
| Kirim bersamaan | `POST /pesanan/:id/kirim` mengunci baris pesanan (`SELECT … FOR UPDATE`) **dan** `pg_advisory_xact_lock` per produk yang dikirim (urut berdasarkan `produk_id` agar tidak deadlock), baru menghitung isi gudang. Dua kiriman yang berebut stok terakhir: satu berhasil, satu `409` |
| Catatan produksi | Tabel baru `produksi_catatan (id, produksi_id FK, waktu, teks, oleh)`. Tidak masuk `catatan` karena bukan perubahan data |
| Pembayaran | Status bayar diturunkan dari `Σ pembayaran` vs total, dihitung ulang di transaksi yang sama. Pembayaran tidak bisa dikoreksi di MS1; salah catat → bilang tim (backlog) |

## Task

### P1. Pesanan: catat, daftar, detail
- **Sumber:** A.11 (`GET /pesanan`, `GET /pesanan/:id`, `POST /pesanan`); checklist MS1 1
- **API:** modul `pesanan`. `unit` diambil dari `produk.jenis`, bukan dari body. Harga baris dibekukan dari `produk.harga` saat dicatat. Stok kurang **tidak menolak** pencatatan, hanya ditandai di `cekStok`. Filter, urutan, dan paginasi memakai `shared/pagination.js`.
- **Web:** `/pesanan`: `OrderList`, `FilterDrawer`, `OrderForm` (tanpa "isi dari saran", yang masuk P4), detail nota di `Drawer`. Tombol simpan nonaktif selama permintaan berjalan, dan `Idempotency-Key` dibuat sekali per form.
- **Selesai bila:** permintaan yang sama dikirim dua kali dengan kunci sama → satu nota; dua pencatatan bersamaan → nomor berbeda; mengubah harga produk setelah nota dibuat tidak mengubah total nota lama.

### P2. Pesanan: koreksi dan batal
- **Sumber:** A.11 (`PATCH`, `/batal`)
- **API:** alasan wajib; `catatan` berisi sebelum/sesudah di transaksi yang sama; `revisi` naik 1. Nota `dikirim` → koreksi jumlah `409`, batal `409`. Nota `batal` tidak bisa diapa-apakan lagi.
- **Web:** tombol Koreksi dan Batalkan di detail nota, memakai `ReasonDialog`.
- **Selesai bila:** semua transisi yang tidak sah memberi `409` dengan pesan dari A.11; setiap koreksi muncul di tabel `catatan`.

### P3. Pesanan: kirim dan pembayaran
- **Sumber:** A.11 (`/kirim`, `/pembayaran`); keputusan "Kirim bersamaan" dan "Pembayaran"
- **API:** kirim memeriksa stok dengan penguncian; `409` berisi `detail.kurang` per produk. Pembayaran melebihi sisa → `400` dengan pesan sisa dalam rupiah.
- **Migrasi:** kolom `dikirim_pada` dan `selesai_pada` (lihat Keputusan bawaan "Waktu masuk/keluar stok"), lalu perbarui `v_isi_gudang` menjadi rumus lengkap §2.3: hitung rak terakhir + Σ `produksi_baris.jadi` dengan `selesai_pada` sesudahnya − Σ pesanan dengan `dikirim_pada` sesudahnya. Tes wajib: pesanan dicatat **sebelum** hitung rak tetapi dikirim **sesudahnya** harus mengurangi isi gudang.
- **Web:** tombol Tandai dikirim dan `PaymentForm`; chip status kirim/bayar diperbarui tanpa memuat ulang halaman.
- **Selesai bila:** tes dengan dua `kirim` paralel untuk stok yang hanya cukup satu → tepat satu berhasil; bayar sebagian lalu lunas mengubah status `belum → sebagian → lunas`.

### P4. Pesanan: isi dari saran, nota cetak, unduh Excel
- **Sumber:** A.11 (`/pesanan/saran`, `/pesanan/export.xlsx`)
- **API:** saran = rata-rata maksimal 3 nota terakhir pemesan yang tidak batal, dibulatkan sesuai `jenis`. Pemesan tanpa riwayat → `baris: []` dengan `dasar` yang menjelaskan alasannya. Export memakai kolom yang sama dengan sheet `Dtl_Pesanan`, sehingga file hasil export bisa diunggah ulang lewat M2 tanpa error (uji ini).
- **Web:** tombol "Isi dari saran" di `OrderForm`; `InvoiceView` dengan `window.print` dan CSS `@media print`; tombol unduh Excel mengikuti filter aktif.
- **Selesai bila:** export → unggah ulang di database kosong menghasilkan nota yang sama.

### P5. Produksi: simpan rencana dan ubah
- **Sumber:** A.12 (`GET /produksi?bulan`, `POST /produksi`, `PATCH /produksi/:id`); checklist MS1 2
- **API:** modul `produksi`. Tanggal `selesai` dihitung dengan **memanggil rumus jadwal yang sama** dengan M6 (pindahkan ke `shared/` kalau perlu, karena sekarang dipakai dua modul), bukan dihitung ulang. `PATCH` hanya boleh saat `direncanakan`, dengan alasan.
- **Web:** `SavePlanButton` di halaman Hitung produksi; halaman `/produksi` dengan `ProductionCalendar` bulanan dan `ProductionList`.
- **Selesai bila:** rencana yang disimpan dari Hitung punya tanggal selesai yang sama persis dengan yang tampil di Hitung.

### P6. Produksi: mulai, selesai, batal, catatan
- **Sumber:** A.12 (transisi status di bawah contoh)
- **API:** transisi sah hanya `direncanakan → dibuat → selesai` dan `direncanakan|dibuat → batal`; selain itu `409`. Selesai: `jadi < rencana` tanpa alasan → `400`. Hasil `jadi` menambah isi gudang lewat `v_isi_gudang` (tanpa kolom stok). Ubah `saran` agar `dalamProses` membaca produksi `direncanakan|dibuat` dari DB.
- **Web:** tombol status dan `FinishForm` ("Berapa yang jadi?"), `ProductionNotes`.
- **Selesai bila:** siklus rencana → mulai → selesai menaikkan isi gudang tepat sebesar `jadi`, dan saran di Beranda turun sesuai produksi yang sedang berjalan sebelum selesai.

### P7. Catatan perubahan
- **Sumber:** A.13
- **API:** modul `catatan`, hanya `GET /catatan?bagian` dengan paginasi. Cek trigger append-only di DB benar-benar menolak `UPDATE` dan `DELETE` (tambahkan tes kalau belum ada).
- **Web:** `/catatan` dengan `AuditTimeline` dan filter bagian.
- **Selesai bila:** koreksi pesanan, batal produksi, ubah pengaturan, dan ubah master semuanya muncul dengan ringkasan yang terbaca manusia.

### P8. Laporan tambahan
- **Sumber:** `rencana-teknis.md` §3 baris laporan (MS1); checklist MS1 3 baris FS
- **API:** `GET /laporan/produk-teratas`, `GET /laporan/ritme-produksi` di modul `laporan`. Tambah dulu ke `openapi.yaml` (belum ada contoh di Lampiran A: ikuti bentuk `/laporan/ringkasan`, dan tandai "RAGU:" untuk bentuk yang kamu tentukan sendiri).
- **Web:** `TopProducts` dan `ProductionRhythm` di `/laporan`.
- **Selesai bila:** filter tanggal dan jenis yang sudah ada berlaku juga untuk dua grafik baru.

### P9. Audit akhir MS1
- Semua endpoint `POST/PATCH/PUT` punya schema Joi dan tes `400` untuk request salah bentuk (pakai `stub.test.js` sebagai pola daftar endpoint).
- E2E Playwright siklus penuh: catat pesanan → simpan rencana produksi dari Hitung → mulai → selesai → kirim pesanan → bayar → cek isi gudang → cek Catatan perubahan.
- Seed demo (`seed:demo`) ditambah nota dan produksi contoh dengan berbagai status supaya halaman Pesanan dan Produksi tidak kosong saat juri membuka.

## Urutan dan ketergantungan

```
P1 ── P2 ── P3 ── P4
P5 ── P6 ──┘ (P3 butuh v_isi_gudang lengkap; P6 butuh P3 untuk menguji stok)
P7, P8 (bebas, setelah P1)        P9 (terakhir)
```

Satu jalur: **P1 → P2 → P5 → P3 → P6 → P4 → P7 → P8 → P9**.

## Di luar MS1 FS (jangan dikerjakan)

- DS: regresi mingguan, backtest, kalender kejadian, dan cuaca (checklist MS1 3–4). FS hanya menampilkan hasilnya kalau kontrak `/forecast` berubah.
- AE: tuning intent, uji luar konteks.
- MS2: `GET /ai/riwayat`, tampilan intent & sumber di chat. MS3: ongkir, resi, Telegram.
- Koreksi pembayaran, kirim sebagian per baris, multi-user.
