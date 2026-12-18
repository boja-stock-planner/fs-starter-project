# Panduan kerja tim FS

Panduan ini untuk anggota yang baru mulai mengerjakan proyek. Ikuti urutannya saat pertama kali menyiapkan komputer, lalu gunakan checklist saat mengerjakan setiap tugas.

## 1. Kenali proyeknya dulu

Boja Stock Planner membantu admin membaca pesanan, stok, perkiraan permintaan, dan kebutuhan produksi. Tim FS mengerjakan tampilan, server, dan database dalam repo `fs/` ini.

Starter sudah menyediakan login, contoh Pengaturan → Angka dasar yang tersambung ke database, struktur tabel, data sintetis, alat tes, dan kerangka fitur MVP. Banyak fitur lain **masih perlu dibuat**: halaman kerangka belum sama dengan fitur lengkap, dan endpoint stub mengembalikan `501 NOT_IMPLEMENTED`. Tes berlabel `todo` atau `skip` juga belum membuktikan fitur selesai.

| Folder atau file | Isinya | Kapan dibuka |
|---|---|---|
| `api/` | Backend Express dan database | Membuat endpoint, aturan bisnis, atau query |
| `web/` | Frontend React | Membuat halaman dan interaksi |
| `e2e/` | Tes browser dari ujung ke ujung | Memeriksa alur beberapa bagian bersama |
| `docs/rencana-teknis.md` | Aturan bisnis, struktur data, dan kontrak | Memahami apa yang harus dibuat |
| `docs/checklist-pengembangan.md` | Daftar pekerjaan lanjutan | Memilih dan memeriksa tugas |
| `mockup/index.html` | Acuan tampilan dan teks | Membuat halaman |
| `docs/ref/` | Gambar acuan dari mockup | Membandingkan tampilan HP, desktop, dan tema |
| `api/openapi.yaml` | Daftar kontrak API | Memeriksa request, response, dan error |
| `ds/output/sintetis/seed_web/` | Data sintetis untuk seed | Memahami data contoh |

Istilah yang sering dipakai: **request** adalah permintaan dari frontend ke API; **response** adalah jawaban API; **endpoint** adalah alamat dan metode untuk permintaan; **seed** mengisi database dengan data contoh; **migrasi** membuat atau mengubah struktur database; **mock** adalah jawaban contoh untuk pengembangan atau tes; **stub** adalah tempat fitur yang belum diimplementasikan.

## 2. Siapkan komputer sekali saja

Semua perintah dalam panduan ini dijalankan dari terminal di folder **`fs/`**, kecuali disebut lain. Perintah yang diawali `npm run ... -w api` tetap dijalankan dari `fs/`, bukan dengan pindah ke folder `api/`.

- [ ] Pasang Node.js 22, npm, Docker dengan Compose, dan Git.
- [ ] Buka folder repo `fs/` di editor dan terminal. Jika repo belum ada di komputer, minta alamat repo kepada tim; jangan memakai folder proyek lain sebagai pengganti.
- [ ] Periksa alat tersedia:

```bash
node --version
npm --version
docker --version
docker compose version
git --version
```

- [ ] Jalankan PostgreSQL proyek dan pasang dependensi:

```bash
docker compose up -d
cp api/.env.example api/.env
npm install
```

Perintah `cp` tersedia di macOS, Linux, dan Git Bash. Di PowerShell gunakan `Copy-Item api/.env.example api/.env`. Salin `.env.example` hanya saat pertama kali; jangan menimpa `.env` yang sudah disesuaikan. Jangan pernah commit `.env`.

- [ ] Periksa `api/.env`: `DATABASE_URL` lokal harus menuju database pengembangan yang boleh diisi ulang. Contoh bawaan memakai `boja_dev` pada port **5433**. Jangan arahkan ke database produksi atau database milik orang lain.
- [ ] Buat struktur dan isi data demo:

```bash
npm run migrate -w api
npm run seed:demo -w api
```

**Penting:** `seed:demo` menghapus dan mengganti isi tabel aplikasi di database yang ditunjuk `DATABASE_URL`. Periksa alamat database sebelum setiap seed, termasuk seed dengan skenario. Gunakan hanya database demo/pengembangan yang memang boleh direset.

- [ ] Jalankan aplikasi:

```bash
npm run dev
```

Biarkan terminal ini terbuka. Buka `http://localhost:5173`, masuk dengan username `admin` dan sandi `boja-demo` jika masih memakai `.env.example`. API tersedia di `http://localhost:3000/api/v1`; dokumentasi endpoint ada di `http://localhost:3000/api/docs`. Tekan `Ctrl+C` di terminal untuk menghentikan aplikasi.

- [ ] Buka Pengaturan → Angka dasar. Coba ubah nilai yang valid, isi alasan, simpan, dan muat ulang halaman. Ini contoh alur yang sudah tersambung ke database.
- [ ] Baca bagian tes di bawah sebelum menjalankan pemeriksaan lengkap. Jika tidak jalan, lihat bagian kendala di akhir panduan dan README masing-masing folder.

## 3. Mulai setiap tugas dengan checklist ini

- [ ] Baca tiket sampai paham: siapa yang memakai fitur, apa yang dilakukan, dan hasil yang diharapkan.
- [ ] Cari butirnya di `docs/checklist-pengembangan.md` dan rincian aturan di `docs/rencana-teknis.md`. Untuk tampilan dan teks, buka `mockup/index.html` dan `docs/ref/`.
- [ ] Pastikan batas tugas: halaman mana, endpoint apa, data apa, validasi apa, dan keadaan gagal apa. Jika aturan atau teksnya tidak jelas, tanyakan ke tim sebelum mengarang.
- [ ] Periksa apakah modul dan tesnya sudah ada. Untuk contoh fitur yang selesai, baca `api/src/modules/pengaturan/` dan `web/src/features/pengaturan/`.
- [ ] Buat branch dari branch dasar yang disepakati tim, misalnya:

```bash
git status
git switch -c fitur/nama-tugas
```

Jika ada perubahan yang bukan milik tugasmu, tanyakan ke pemiliknya; jangan menghapus atau memasukkannya ke commit tanpa kesepakatan. Jangan membuat branch baru di atas branch yang salah.

- [ ] Pilih satu perilaku kecil. Tulis tesnya atau ubah `it.todo` menjadi tes yang benar-benar berisi pemeriksaan.
- [ ] Jalankan tes itu. Pastikan gagal **karena perilakunya belum ada**, bukan karena salah impor atau salah menyiapkan database.
- [ ] Isi kode yang diperlukan sampai tes lulus. Ulangi untuk perilaku berikutnya: kondisi normal, input tidak valid, keadaan kosong, dan gagal yang relevan.
- [ ] Jalankan pemeriksaan sesuai bagian 9, cek perubahan dengan `git diff`, lalu minta review melalui PR sesuai `CONTRIBUTING.md`.

## 4. Pahami bagian backend

Backend menerima HTTP request, memeriksa input, menjalankan aturan, lalu mengembalikan HTTP response. Struktur acuan ada di `api/src/modules/pengaturan/`:

| File | Tugasnya | Contoh pertanyaan |
|---|---|---|
| `*.routes.js` | Menerima request, memanggil pekerjaan yang diperlukan, dan mengirim response | Endpoint dan metode HTTP-nya apa? |
| `*.schema.js` | Memeriksa bentuk dan nilai input dengan Joi | Apakah kolom wajib ada dan nilainya valid? |
| `*.service.js` | Mengatur urutan pekerjaan fitur | Perlu transaksi atau catatan perubahan? |
| `*.rules.js` | Aturan bisnis atau perhitungan murni | Berapa jumlah yang perlu dibuat? |
| `*.repo.js` | Membaca dan menulis database dengan SQL | Baris mana yang harus diambil atau disimpan? |
| `*.test.js` | Memeriksa perilaku yang diharapkan | Hasilnya benar saat berhasil dan gagal? |

Tidak setiap request harus melewati semua file. Contohnya route GET pengaturan saat ini membaca lewat repo. Letakkan kode sesuai tugasnya; jangan membuat lapisan tambahan hanya agar semua file terpakai.

Untuk endpoint yang mengubah data: baca kontrak di `api/openapi.yaml` dan rencana teknis, buat tes untuk request valid dan tidak valid, periksa sesi, lalu isi route/schema/service/repo sesuai kebutuhan. Gunakan `recordCatatan` dan transaksi yang sama jika perubahan fitur memang harus dicatat. Tes penyimpanan memakai PostgreSQL sungguhan, bukan tiruan repo.

**CRUD** berarti membuat, membaca, mengubah, dan menghapus data. Jangan menganggap semua data boleh dihapus: baca aturan fitur. Rencana menyebut pesanan dan produksi dikoreksi atau dibatalkan dengan alasan, bukan langsung dihapus. Perbarui `api/openapi.yaml` jika kontrak endpoint berubah.

### Latihan nyata: rumus saran produksi

Latihan ini mengubah kode proyek, jadi kerjakan di branch latihan dan sepakati dulu dengan tim bila akan digabung.

1. Buka `api/src/modules/saran/saran.rules.js`, `api/src/modules/saran/saran.rules.test.js`, `api/test/fixtures/uji_rumus.json`, dan bagian 3.1 di `docs/rencana-teknis.md`.
2. Baca input dan hasil yang diharapkan di tes. Pahami kasus stok kosong, stok berlebih, belum hitung rak, produksi berjalan, dan belum ada perkiraan.
3. Pada tes rumus, ubah `describe.skip(...)` menjadi `describe(...)`. Jalankan:

```bash
npm test -w api -- src/modules/saran/saran.rules.test.js
```

4. Pastikan tes rumus gagal karena fungsi masih melempar `NOT_IMPLEMENTED`. Jangan mengubah angka harapan hanya agar tes hijau.
5. Isi `calculateSaran` di `saran.rules.js` mengikuti rencana teknis; jalankan tes lagi selama mengerjakan. Baca nilai yang bisa diatur admin dari `pengaturan`, bukan membuat nilai tetap baru.
6. Tes aktif bernama `marks the calculation as not implemented` memang mengharapkan stub melempar error. Ketika rumus sudah dibuat, **hapus atau ganti tes stub itu** dengan pemeriksaan perilaku yang benar; kalau dibiarkan, tes tersebut justru akan gagal saat implementasi bekerja.
7. Setelah seluruh kasus lulus, jalankan `npm run check`. Jika ada aturan yang tidak jelas atau hasil contoh bertentangan, berhenti dan tanyakan ke tim.

## 5. Pahami bagian frontend

Frontend menampilkan informasi dan menerima tindakan pengguna. Ia memanggil API melalui HTTP, bukan mengakses database atau layanan DS/AE secara langsung.

Contoh yang sudah berfungsi ada di `web/src/features/pengaturan/`:

- `PengaturanPage.jsx`: halaman pengaturan.
- `AngkaDasarTab.jsx`: isian dan interaksi angka dasar.
- `pengaturanApi.js`: request dan pengelolaan hasil API.
- `AngkaDasarTab.test.jsx`: tes interaksi dan request.

Untuk halaman baru atau kerangka yang sudah ada:

- [ ] Baca tugas, mockup, gambar acuan, dan kontrak API. Catat keadaan normal, memuat, kosong, gagal, dan input salah yang memang dibutuhkan.
- [ ] Buka `web/src/features/<fitur>/`. Misalnya, untuk gudang lihat `GudangPage.jsx`, `gudangApi.js`, `gudang.copy.js`, `gudang.mocks.js`, dan `GudangPage.test.jsx`.
- [ ] Ubah satu `it.todo` menjadi tes yang memeriksa perilaku pengguna, lalu jalankan sampai gagal. Contoh perintah:

```bash
npm test -w web -- src/features/gudang/GudangPage.test.jsx
```

- [ ] Isi komponen halaman, interaksi, dan komunikasi API yang dibutuhkan. Gunakan teks dari mockup, komponen `web/src/shared/ui/`, dan token warna yang tersedia. Jika endpoint belum selesai, koordinasikan kontrak dan gunakan mock untuk pengembangan.
- [ ] Jalankan tes lagi sampai lulus. Periksa tampilan HP 375 px, desktop, dan mode gelap; bandingkan dengan `docs/ref/`.
- [ ] Untuk contoh tes frontend yang sudah aktif:

```bash
npm test -w web -- src/features/pengaturan/AngkaDasarTab.test.jsx
```

Tes frontend menggunakan respons HTTP simulasi sehingga tidak memerlukan server API. Untuk mencoba mock di browser, jalankan `npm run dev:mock -w web` dari `fs/` dan buka alamat Vite yang muncul. Pita **Mode data contoh** menandai mode ini; jawabannya contoh, bukan bukti backend sudah selesai. Hentikan proses dengan `Ctrl+C`.

Saat server web mode pengembangan aktif, buka `/dev/komponen` untuk melihat galeri komponen. Halaman ini khusus pengembangan dan tidak tersedia di build produksi.

## 6. Database, migrasi, dan data contoh

Struktur database dibuat oleh file SQL di `api/migrations/`. Lihat `001_skema_awal.sql` dan `002_kolom_wajib.sql` bersama diagram serta aturan data di `docs/rencana-teknis.md` bagian 2.

Contoh hubungan: `pesanan` terhubung ke `pemesan`; `pesanan_baris` menghubungkan pesanan dan produk; `resep_bahan` menghubungkan produk dan bahan; `forecast` terhubung ke `forecast_run` dan produk. `forecast_run.model` adalah teks biasa: nama `mock` dan nama model eksperimen boleh disimpan.

Untuk mengubah struktur database:

1. Pastikan perubahan memang diminta dan pahami dampaknya terhadap data yang sudah ada. Baca aturan di rencana teknis.
2. Buat migrasi dengan nama sesuai perubahan, misalnya:

```bash
npm run make:migration -w api -- tambah_kolom_contoh
```

3. Isi bagian `-- Up Migration` dan `-- Down Migration` dengan perubahan yang sesuai. Tulis tes database yang relevan, termasuk data yang sudah ada dan rollback jika dibutuhkan.
4. Jalankan `npm run migrate -w api` pada database pengembangan, lalu tes. Jangan menjalankan rollback atau seed pada database yang isinya harus dipertahankan. Perintah rollback proyek dapat membatalkan banyak migrasi; pahami dampaknya sebelum menjalankannya.

Untuk mencoba skenario demo, **setiap perintah berikut me-reset data demo lebih dulu**, lalu menerapkan skenario dalam transaksi yang sama:

```bash
npm run seed:demo -w api -- --skenario gudang-belum-dihitung
npm run seed:demo -w api -- --skenario riwayat-pendek
npm run seed:demo -w api -- --skenario produksi-berjalan
```

Jalankan satu skenario yang dibutuhkan, bukan ketiganya untuk digabung. Untuk kembali ke data demo awal, jalankan `npm run seed:demo -w api` tanpa opsi skenario. Data ini sintetis, bukan data pelanggan sungguhan.

## 7. Pakai generator saat memang diperlukan

Cek folder tujuan dulu: modul dan fitur MVP sudah banyak disediakan. Generator menolak nama tidak valid dan tidak menimpa file yang sudah ada. Contoh berikut adalah pola perintah; ganti nama dengan tugas yang benar-benar baru:

```bash
npm run make:module -w api -- nama-modul-baru
npm run make:feature -w web -- nama-fitur-baru
npm run make:seeder -w api -- nama-skenario-baru
npm run make:component -w web -- NamaKomponenBaru
```

Nama modul, fitur, dan skenario memakai huruf kecil dan tanda hubung; nama komponen memakai PascalCase; nama migrasi memakai huruf kecil dan garis bawah. Baca pesan generator setelah dijalankan dan sambungkan modul, route, navigasi, atau mock yang memang dibutuhkan. Generator membuat **kerangka**, bukan fitur selesai: tulis tes dan isi kodenya.

## 8. Perkiraan dan layanan DS/AE

API memiliki klien dengan mode `mock` untuk pengembangan. Pengaturan ada di `api/.env`: `ML_MODE=mock` dan `ML_MOCK_SKENARIO=normal` pada contoh awal. Skenario `lambat`, `kuota-habis`, dan `mati` membantu mencoba keadaan gagal. Mulai ulang API setelah mengubah `.env`.

Saat layanan FastAPI siap dan tim sudah memiliki alamat serta kunci, ikuti bagian **Menyambungkan layanan DS/AE** di `api/README.md`. Simpan kunci hanya di konfigurasi server, bukan di frontend atau Git. Keberadaan klien dan data contoh belum berarti integrasi fitur perkiraan dan Tanya AI sudah selesai.

## 9. Tes dan pemeriksaan sebelum PR

| Tujuan | Perintah dari `fs/` | Kebutuhan |
|---|---|---|
| Satu tes aturan API | `npm test -w api -- src/modules/saran/saran.rules.test.js` | Tidak perlu database untuk tes aturan murni ini |
| Satu tes frontend | `npm test -w web -- src/features/pengaturan/AngkaDasarTab.test.jsx` | Tidak perlu API berjalan |
| Semua lint dan tes | `npm run check` | PostgreSQL tes tersedia |
| Tes browser E2E | `npm run test:e2e` | PostgreSQL, database `boja_e2e`, Chromium |
| Build frontend | `npm run build -w web` | Dependensi terpasang |

Tes database menggunakan database khusus bernama `boja_test`; tes E2E menggunakan `boja_e2e` dan **me-reset isinya**. Jangan gunakan database yang datanya ingin disimpan. Lihat `api/README.md` dan `e2e/README.md` untuk `TEST_DATABASE_URL`, `E2E_DATABASE_URL`, serta persiapan Chromium (`npx playwright install chromium`). E2E menyalakan server sendiri; hentikan server yang memakai port 3000/5173 jika terjadi bentrok.

Arti hasil tes: `passed` berarti tes yang aktif lulus; `failed` berarti ada pemeriksaan gagal; `skipped` tidak dijalankan; `todo` baru daftar pekerjaan tanpa tes aktif. Jangan menganggap `skip` dan `todo` sebagai fitur selesai. Saat mengerjakan satu butir, aktifkan atau tulis tes yang sesuai lalu buktikan gagal sebelum implementasi.

Checklist sebelum PR:

- [ ] Tes baru gagal karena perilaku yang diminta belum ada, lalu lulus setelah implementasi.
- [ ] `npm run check` dan `npm run test:e2e` lulus; catat jika ada kendala dan beri tahu reviewer.
- [ ] Tampilan dicek pada 375 px dan mode gelap, dibandingkan dengan mockup/`docs/ref/` bila ada perubahan UI.
- [ ] Request, response, validasi, kondisi kosong, dan error sesuai tugas; kontrak API diperbarui jika berubah.
- [ ] Tidak ada `.env`, data sensitif, atau file lain di luar tugas dalam perubahan.
- [ ] `git diff` sudah dibaca; nama fungsi dan variabel jelas, tidak ada angka tanpa penjelasan, dan kode mengikuti pola domain proyek.
- [ ] Buat commit pendek sesuai Conventional Commits, misalnya `feat(api): add stock count`, tanpa trailer. Buat PR kecil dan minta satu reviewer sesuai `CONTRIBUTING.md`.

### Menyimpan pekerjaan dan mengajukan PR

Setelah checklist di atas selesai, lihat perubahan yang akan dikirim:

```bash
git status
git diff
```

Tambahkan hanya file yang memang termasuk tugas. Misalnya, jika tugas hanya mengubah file rumus dan tesnya:

```bash
git add api/src/modules/saran/saran.rules.js api/src/modules/saran/saran.rules.test.js
git diff --cached
git commit -m "feat(api): calculate production suggestion"
```

Nama file dan pesan commit harus disesuaikan dengan tugas yang dikerjakan. `git diff --cached` menunjukkan isi yang akan masuk commit; jika ada file yang tidak dikenal, berhenti dan periksa dulu. Setelah commit, ikuti kesepakatan tim untuk mengirim branch ke repo bersama dan membuat PR. Isi checklist pada template PR, jelaskan perubahan dan hasil tes, lalu minta satu reviewer. Jangan mengirim ke remote jika belum diizinkan atau belum jelas repo tujuannya.

## 10. Jika ada kendala

- **Perintah tidak ditemukan:** pastikan terminal berada di `fs/`, Node/npm terpasang, dan `npm install` selesai.
- **Database tidak terhubung:** pastikan Docker berjalan, periksa `docker compose ps`, port 5433, serta URL database di `api/.env` atau variabel tes.
- **Port sudah dipakai:** cari proses yang memakai port tersebut dan koordinasikan sebelum menghentikannya; jangan sembarang menghentikan layanan orang lain.
- **Login gagal:** pastikan memakai akun dan konfigurasi demo yang sesuai, serta API sudah berjalan. Jangan menempelkan sandi atau isi `.env` ke chat publik.
- **Muncul 501 `NOT_IMPLEMENTED`:** endpoint itu masih stub; cek tugasnya dan implementasikan setelah membuat tes.
- **Tes gagal:** baca nama tes dan pesan error, bedakan kesalahan penyiapan dari perilaku aplikasi, lalu jalankan tes terkait saja. Jangan mengubah ekspektasi tanpa memahami aturan.
- **Rumus, teks, atau kontrak ambigu:** tulis contoh input, hasil yang membingungkan, dan sumber yang bertentangan; tanyakan ke tim sebelum meneruskan.

Bacaan berikutnya: `CONTRIBUTING.md` untuk alur PR, `api/README.md` untuk backend dan tes kontrak, `web/README.md` untuk frontend, dan `e2e/README.md` untuk browser test.
