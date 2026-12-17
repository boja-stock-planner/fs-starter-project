# API

API memakai Express dan PostgreSQL. Jalankan dari root repo sesuai README utama. Dokumentasi endpoint tersedia di `/api/docs`.

## Menambah modul

Gunakan `src/modules/pengaturan/` sebagai contoh:

1. Tulis tes perilaku dan jalankan hingga gagal karena perilaku yang diminta belum ada.
2. Buat route untuk request dan response, schema untuk validasi, rules untuk aturan murni, service untuk alur, dan repo untuk SQL.
3. Hubungkan route di `src/app.js`. Lindungi endpoint admin dengan `requireAuth`.
4. Jalankan `npm run check -w api` sampai lulus, lalu commit.

Modul tidak mengimpor modul lain; kode bersama berada di `src/shared/`. Hanya `*.repo.js` dan `src/shared/db.js` boleh mengimpor `pg`. Aturan murni (`*.rules.js`) tidak mengimpor Express, PostgreSQL, atau Joi. Perubahan yang perlu catatan memakai `recordCatatan` dalam transaksi yang sama.

Tambahkan endpoint baru ke `openapi.yaml`, termasuk body, response, dan error yang berlaku. Gunakan komponen error yang sudah ada.

## Contoh dan menjalankan tes

Tes aturan bisnis tidak memerlukan database. Contohnya, `pengaturan.rules.test.js` memeriksa bahwa nilai yang sama tidak dianggap berubah:

```js
expect(pickChangedPengaturan({ gilingKgPerHari: 30 }, { gilingKgPerHari: 30 }))
  .toEqual({ sebelum: {}, sesudah: {} });
```

Jalankan kelompok ini dengan `npm test -w api -- src/modules/pengaturan/pengaturan.rules.test.js`.

Tes endpoint di `pengaturan.test.js` memakai Supertest dan PostgreSQL `boja_test` sungguhan. Tes menyiapkan ulang skema dan mengisi data sintetis, jadi database itu harus khusus untuk tes. Jalankan dengan `npm test -w api -- src/modules/pengaturan/pengaturan.test.js` setelah Docker Compose berjalan.

Untuk semua tes dan aturan batas API, jalankan `npm run check -w api`. Jika koneksi ditolak, periksa container PostgreSQL dan `TEST_DATABASE_URL`; nama database uji harus `boja_test`.

## Menyambungkan layanan DS/AE

FastAPI mengikuti kontrak [perkiraan §5.4](../docs/rencana-teknis.md#54-kontrak-fastapi-forecast), [klasifikasi dan jawaban §6.4](../docs/rencana-teknis.md#64-kontrak-fastapi-classify-dan-ask), dan [health A.14](../docs/rencana-teknis.md#a14-kontrak-fastapi-dipakai-express-didokumentasikan-di-docs-fastapi). Ubah `ML_MODE=http`, `ML_BASE_URL`, dan `ML_INTERNAL_KEY` di konfigurasi API. `GET /api/v1/health` memperlihatkan mode yang dipilih; ini belum memastikan FastAPI tersedia.

Jalankan tes kontrak ke layanan yang siap: `ML_CONTRACT_URL=<url> ML_CONTRACT_KEY=<key> npm run test:contract -w api`. Tanpa kedua variabel tersebut, tes hanya memakai penyedia mock dan server lokal.

## Nanti: banyak akun dan peran

Data usaha tetap dipakai bersama. Saat perlu banyak akun: (1) buat migrasi tabel `akun` dengan id UUID, username unik, password_hash, role dan aktif; (2) ubah `akun.source.js` agar membaca tabel; (3) buat `requireRole(...roles)` saat ada peran kedua; (4) buat halaman kelola akun. Modul lain menggunakan `req.user` dan tidak perlu mengetahui penyimpanan akun.
