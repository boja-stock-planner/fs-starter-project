# Boja Stock Planner

Boja Factory perlu mengetahui racikan yang harus dibuat lagi, jumlahnya, dan bahan yang dibutuhkan. Aplikasi ini membantu admin membaca riwayat pesanan dan stok agar keputusan produksi lebih mudah dibuat.

Baru bergabung atau belum pernah mengerjakan proyek ini? Mulai dari [panduan kerja tim FS](docs/panduan-tim-fs.md).

## Struktur proyek

- `api/`: API Express dan migrasi PostgreSQL.
- `web/`: aplikasi React untuk admin.
- `docs/`: rencana teknis dan pengembangan.
- `ds/output/sintetis/seed_web/`: data sintetis untuk demo.
- `mockup/`: acuan tampilan dan teks.

## Menjalankan di komputer sendiri

Prasyarat: Node.js 22, npm, dan Docker dengan Compose. PostgreSQL proyek memakai port **5433** agar tidak mengganggu PostgreSQL lain pada port 5432.

```sh
docker compose up -d
cp api/.env.example api/.env
npm install
npm run migrate -w api
npm run seed:demo -w api
npm run dev
```

Buka `http://localhost:5173`. Masuk dengan username `admin` dan sandi `boja-demo`. API tersedia melalui `http://localhost:3000/api/v1`, dan dokumentasi melalui `http://localhost:3000/api/docs`.

Perintah `seed:demo` **menghapus dan mengganti isi tabel aplikasi** dengan data sintetis. Jalankan hanya pada database pengembangan atau demo yang memang boleh direset.

## Mengganti sandi

Buat hash baru, lalu masukkan ke `ADMIN_PASSWORD_HASH` pada `api/.env` atau environment server:

```sh
npm run hash-password -w api -- 'sandi-baru'
```

Naikkan `SESSION_VERSION` untuk mencabut semua sesi lama, lalu mulai ulang layanan. Gunakan `JWT_SECRET` acak yang berbeda untuk setiap deployment; jangan gunakan nilai contoh untuk server publik.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Jalankan API dan web bersama |
| `npm run check` | Jalankan lint, aturan batas modul, dan seluruh tes |
| `npm run build -w web` | Build web untuk produksi |
| `npm run migrate -w api` | Terapkan migrasi database |
| `npm run migrate:down -w api` | Batalkan migrasi database |
| `npm run seed:demo -w api` | Reset database dengan data sintetis |
| `npm test -w api` / `npm test -w web` | Jalankan tes satu workspace |

Tes database memakai `boja_test` di port 5433. Untuk lingkungan lain, atur `TEST_DATABASE_URL` ke database bernama `boja_test`.

## Deploy

Buat database PostgreSQL dan layanan API dari `render.yaml`. Isi nilai rahasia di dashboard Render. Setelah API tersedia, ganti `https://GANTI-DENGAN-URL-RENDER.onrender.com` di `web/netlify.toml` dengan URL layanan API. Deploy repo ini ke Netlify; aturan `/api/*` harus tetap berada sebelum fallback halaman web.

Dataset dalam repo ini dibuat sintetis untuk pengembangan dan demo. Angka dan nama di dalamnya bukan data pelanggan atau rekomendasi produksi.

## Tes dan kendala umum

Jalankan `npm run check` sebelum menggabungkan perubahan. Contoh tes aturan bisnis ada di `api/src/modules/pengaturan/pengaturan.rules.test.js`; tes endpoint dengan PostgreSQL ada di `api/src/modules/pengaturan/pengaturan.test.js`; tes alur antarmuka ada di `web/src/features/pengaturan/AngkaDasarTab.test.jsx`. Lihat README masing-masing workspace untuk perintah yang lebih spesifik.

- **Port 5433 sudah dipakai:** hentikan layanan yang memakainya atau sesuaikan port Compose dan URL database di `api/.env` serta `TEST_DATABASE_URL`.
- **Koneksi database gagal:** periksa `docker compose ps`, tunggu PostgreSQL siap, lalu jalankan ulang migrasi.
- **Tidak bisa masuk:** pastikan `api/.env` sudah dibuat, gunakan akun demo di atas, lalu mulai ulang API setelah mengubah environment.
- **`/api` tidak terhubung di Netlify:** periksa URL Render di `web/netlify.toml` dan kesehatan API di `/api/v1/health`.
