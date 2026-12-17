# Rencana implementasi FS: starter project

**Tujuan:** membangun fondasi `web/` (React) dan `api/` (Express) yang berjalan, teruji, dan rapi, ditambah **satu fitur contoh dari ujung ke ujung** (Pengaturan › Angka dasar). Tim FS cukup meniru polanya untuk modul lain.

**Arsitektur:** satu repo, dua folder yang tidak saling meng-import. `web/` hanya bicara ke `api/` lewat HTTP `/api/v1`. Di lokal, Vite meneruskan `/api` ke Express; di produksi, Netlify melakukan hal yang sama (K7). Setiap modul backend dan setiap fitur frontend berdiri sendiri: tidak boleh meng-import modul/fitur lain, hanya `shared/`.

**Stack:** Node 22 LTS, ESM JavaScript. API: Express 5, Joi, `pg`, node-pg-migrate, bcrypt, jsonwebtoken, cookie-parser, helmet, express-rate-limit, swagger-ui-express, Vitest + Supertest. Web: Vite, React, React Router, Tailwind CSS v4, shadcn/ui (JSX), Axios, TanStack Query, sonner, Vitest + Testing Library + MSW. Postgres 16 (lokal lewat Docker, produksi di Neon).

**Acuan (baca sebelum mengerjakan task terkait):**

| Dokumen | Dipakai untuk |
|---|---|
| `mockup/index.html` | **Acuan utama tampilan dan teks.** Token warna (`:root`), menu (`NAV`, `NAV_EXTRA`), label status (`STATUS`), halaman Angka dasar (`tabAngka()`), ikon (`<symbol id="i-…">`) |
| `docs/rencana-teknis.md` | ERD §2.2, aturan data §2.3, endpoint §3, keamanan §3.2, komponen §4, format error Lampiran A.0, cara porting mockup Lampiran D |
| `ds/output/sintetis/seed_web/` | Data demo, satu CSV per tabel, urutan impor di README-nya |
| `docs/checklist-pengembangan.md` | Pekerjaan lanjutan setelah starter selesai |

## Aturan global (berlaku di semua task)

- **Tanpa jejak alat bantu AI di repo.** Pesan commit tidak memuat trailer `Co-Authored-By`, `Generated with`, atau nama alat. Tidak ada komentar, README, atau nama file yang menyebut alat bantu penulisan kode.
- **File instruksi agen tidak masuk git:** `AGENTS.md`, `CLAUDE.md`, `.codex/`, `.claude/`, `.cursor/`, `.impeccable/`.
- **Data sensitif tidak masuk git:** `docs/*.xlsx` (workbook asli), `.env`. Hanya data sintetis dari `ds/output/sintetis/`.
- **Commit:** Conventional Commits berbahasa Inggris pendek (`feat(api): add pengaturan module`). Satu task = satu commit atau lebih, tidak dicampur antar-task.
- **Bahasa kode:** kata kerja bahasa Inggris + kata benda domain bahasa Indonesia, sama dengan ERD: `findPengaturan`, `updatePengaturan`, `recordCatatan`. Satu konsep satu kata: `pengaturan` (bukan settings/config di domain), `catatan` (bukan log/audit).
- **Teks yang dilihat admin diambil persis dari mockup.** Jangan menulis ulang label atau pesan.
- **Batas modul (ditegakkan lint di Task 7 dan 12):**
  - API: `src/modules/<a>/` tidak meng-import `src/modules/<b>/`. Hanya file `*.repo.js` dan `src/shared/db.js` yang meng-import `pg`. Hanya `src/config.js` dan `scripts/` yang membaca `process.env`. File `*.rules.js` (logika murni) tidak meng-import express, pg, atau joi.
  - Web: `src/features/<a>/` tidak meng-import `src/features/<b>/`. Hanya `src/shared/api/` yang meng-import axios. Warna hanya lewat token, tidak ada hex di komponen.
- **Konstanta bernama dengan satuan** (`SESSION_TTL_DAYS`, `UPLOAD_MAX_BYTES`) di file pemiliknya. Nilai per lingkungan masuk env lewat `config.js`.
- **Tes database memakai Postgres sungguhan** (`boja_test`), bukan tiruan repo.

## Yang sengaja belum dikerjakan starter

Semua modul lain di `rencana-teknis.md` §3 (saran, hitung, gudang, perkiraan, unggah, laporan, ai, pesanan, produksi, catatan), klien FastAPI, panel Tanya AI, dan grafik. Peta lanjutannya ada di bagian akhir dokumen ini. Skema tabelnya **sudah** dibuat di Task 3 dan datanya sudah di-seed di Task 4, jadi tim tinggal menulis modulnya.

## Hasil akhir yang bisa dilihat

1. `docker compose up -d && npm run dev` di root → buka `http://localhost:5173`.
2. Halaman **Masuk** → login dengan akun demo dari `api/.env.example`.
3. **AppShell** seperti mockup: sidebar di laptop, bottom nav di HP (≤1023 px), 10 menu, mode terang/gelap.
4. **Pengaturan › Angka dasar** menampilkan 9 angka dari database (termasuk kapasitas giling dan susut bertanda "contoh"). Ubah angka → isi alasan → tersimpan, muncul toast, tercatat di tabel `catatan`. Angka tidak valid → pesan merah per kolom.
5. `http://localhost:3000/api/docs` → Swagger.
6. `npm run check` di root → lint, aturan batas modul, dan semua tes hijau. CI GitHub Actions menjalankan hal yang sama.
7. Database berisi seluruh data demo sintetis (23 produk, 12 pemesan, 238 nota, 2.413 baris nota).

## Review focus (kasus yang paling mungkin bikin rusak)

1. **Isi `pengaturan` dari CSV berbentuk teks JSON** (`"[1,2,3,4,5,6]"`). Kalau dimuat sebagai string, `hariKerja` jadi teks. Tes di Task 4 memastikan tipenya array.
2. **Kode dengan nol di depan** (`pemesan.kode` `0001`, `pesanan.no` `001`). Kalau parser CSV mengubah jadi angka, nolnya hilang. Tes di Task 4.
3. **PATCH pengaturan sebagian** (hanya `gilingKgPerHari`). Kunci lain tidak boleh berubah, dan `catatan.sebelum/sesudah` hanya memuat kunci yang berubah. Tes di Task 6.
4. **PATCH tanpa perubahan nilai** (angka sama). Tidak menulis `catatan`, tetap 200. Tes di Task 6.
5. **Sesi habis saat admin sedang di halaman.** Interceptor 401 mengarahkan ke `/masuk?lanjut=<path>` dan kembali setelah masuk; `lanjut` yang bukan path internal diabaikan. Tes di Task 9.

---

### Task 1: Siapkan repo

**Files:**
- Create: `.gitignore`, `README.md`, `package.json` (root, workspaces), `docker-compose.yml`, `.nvmrc`, `.editorconfig`
- Modify: `mockup/index.html:5`, `mockup/palet.html:2` (hapus `<meta name="claude:viewport-fit-sides" …>`)

- [ ] **Step 1: Pindahkan riwayat git lama mockup keluar repo.** `mockup/.git` berisi riwayat dengan trailer alat bantu AI. Pindahkan, jangan hapus: `mv mockup/.git ../stockplanner-mockup-git-backup`. Folder mockup lalu ikut repo utama sebagai file biasa.
- [ ] **Step 2: Hapus meta tag** `claude:viewport-fit-sides` dari dua file mockup. Tampilan tidak berubah.
- [ ] **Step 3: Tulis `.gitignore`** berisi: `node_modules/`, `dist/`, `coverage/`, `.env`, `.env.*` kecuali `!.env.example`, `AGENTS.md`, `CLAUDE.md`, `.codex/`, `.claude/`, `.cursor/`, `.impeccable/`, `docs/*.xlsx`, `*.log`, `.DS_Store`.
- [ ] **Step 4: Root `package.json`** dengan `"private": true`, `"workspaces": ["api", "web"]`, scripts `dev` (`concurrently "npm run dev -w api" "npm run dev -w web"`), `check` (`npm run check -w api && npm run check -w web`). `.nvmrc` = `22`.
- [ ] **Step 5: `docker-compose.yml`**: satu service `postgres:16`, port `5432`, user/password `boja`/`boja`, volume bernama, dan skrip init yang membuat dua database `boja_dev` dan `boja_test`.
- [ ] **Step 6: `README.md` root** sementara: nama proyek, satu paragraf masalah (ambil dari `rencana-umum.md` §1), struktur folder, cara menjalankan (diisi lengkap di Task 13).
- [ ] **Step 7: Verifikasi** `git init && git add -A && git status`: tidak ada `.xlsx`, `AGENTS.md`, `.impeccable/`, atau `mockup/.git` yang ter-stage. `docker compose up -d` lalu `psql postgres://boja:boja@localhost:5432/boja_test -c 'select 1'` berhasil.
- [ ] **Step 8: Commit** `chore: initialize monorepo with docs, dataset, and mockup`

### Task 2: API kerangka, config, dan format error

**Files:**
- Create: `api/package.json`, `api/src/config.js`, `api/src/app.js`, `api/src/server.js`, `api/src/shared/httpError.js`, `api/src/shared/errorHandler.js`, `api/src/shared/requestId.js`, `api/src/modules/health/health.routes.js`, `api/.env.example`
- Test: `api/src/config.test.js`, `api/src/app.test.js`

**Interfaces:**
- Produces:
  - `loadConfig(env: object) -> Config` (frozen). `Config = { nodeEnv, isProduction, port, databaseUrl, adminUsername, adminPasswordHash, jwtSecret, sessionVersion, sessionTtlDays, demoMode }`. Divalidasi Joi; env salah → throw `Error` berisi semua nama env yang salah.
  - `createApp({ config, db }) -> express.Application`. Tidak memanggil `listen`; `server.js` yang memanggil.
  - `class HttpError extends Error { constructor(status: number, code: string, message: string, extra?: { fields?, detail? }) }` + pembuat singkat `notFound(message)`, `validationError(fields)`, `unauthorized()`, `conflict(message, detail?)`.
  - `GET /api/v1/health` → `200 { data: { status: "ok", demoMode } }`, tanpa sesi.

- [ ] **Step 1: Tulis tes config.** `loadConfig` dengan env lengkap mengembalikan objek beku; `JWT_SECRET` kurang dari 32 karakter → throw dengan pesan memuat `JWT_SECRET`; `PORT` kosong → default `3000`; `SESSION_TTL_DAYS` default `7`; `SESSION_VERSION` default `1`.
- [ ] **Step 2: Tulis tes app.** Dengan Supertest:
  - `GET /api/v1/health` → 200, body `{ data: { status: "ok", demoMode: false } }`, header `X-Request-Id` ada.
  - `GET /api/v1/tidak-ada` → 404 `{ error: { code: "NOT_FOUND", message: "Alamat tidak ditemukan." } }`.
  - Route uji yang melempar `new Error("boom")` → 500 `{ error: { code: "INTERNAL", message: "Ada kesalahan di server. Data tidak berubah.", detail: { requestId } } }` dan stack tidak ikut terkirim.
  - Body JSON > 100 kb → 413.
- [ ] **Step 3: Jalankan** `npm test -w api`. Harus gagal karena modul belum ada.
- [ ] **Step 4: Implementasikan.** Urutan middleware sesuai `rencana-teknis.md` §3.2 "Middleware Express": `helmet → trust proxy (1) → requestId → express.json({ limit: JSON_BODY_LIMIT }) → cookieParser → routes → 404 → errorHandler`. `JSON_BODY_LIMIT = "100kb"` di `app.js`. Format error mengikuti Lampiran A.0. `server.js` = `loadConfig(process.env)` → buat pool → `createApp` → `listen`.
- [ ] **Step 5: Jalankan** `npm test -w api`. Harus PASS.
- [ ] **Step 6: Commit** `feat(api): add express skeleton with config and error format`

### Task 3: Skema database dan migrasi

**Files:**
- Create: `api/src/shared/db.js`, `api/migrations/001_skema_awal.sql` (atau `.js` node-pg-migrate), `api/test/dbTestSetup.js`
- Test: `api/migrations/skema.test.js`

**Interfaces:**
- Produces:
  - `createPool(databaseUrl: string) -> pg.Pool`
  - `withTransaction(pool, work: (tx) => Promise<T>) -> Promise<T>`. `tx` punya `.query()` sama seperti pool, jadi fungsi repo menerima `db` berupa pool **atau** `tx`.
  - `resetTestDatabase() -> Promise<pg.Pool>` di `api/test/dbTestSetup.js`: migrate down-all lalu up di `boja_test`, kembalikan pool.
  - npm scripts: `migrate` (up), `migrate:down`.

- [ ] **Step 1: Tulis tes skema** terhadap `boja_test`:
  - Semua tabel ERD `rencana-teknis.md` §2.2 ada, **kecuali** `kalender_kejadian`, `area_lokasi`, `cuaca_mingguan` (milik MS1-4, dibuat modulnya nanti).
  - `UPDATE catatan …` dan `DELETE FROM catatan …` ditolak trigger dengan pesan `catatan bersifat append-only`.
  - `INSERT pesanan_baris` dengan `unit = 'liter'` ditolak (CHECK `unit IN ('pcs','kg')`).
  - Enum teks lain sebagai CHECK: `produk.jenis`, `pesanan.status_kirim`, `pesanan.status_bayar`, `produksi.status`, `ai_riwayat.status` dengan nilai persis dari ERD.
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Tulis migrasi** dari ERD: tipe kolom persis seperti ERD (`text` untuk `produk.id`, `pemesan.kode`, `pesanan.no`; `uuid` default `gen_random_uuid()`; `jsonb` untuk `pengaturan.nilai`, `catatan.sebelum/sesudah`, dll.). FK dengan `ON DELETE RESTRICT`. Unique: `pemesan.kode`, `pesanan.no`, `produksi.kode`, `(pesanan_id, produk_id)` di `pesanan_baris`. Trigger append-only di `catatan`. Index di semua kolom FK dan `pesanan.tanggal`.
- [ ] **Step 4: Jalankan** tes, harus PASS. Jalankan juga `npm run migrate:down -w api` lalu `migrate` lagi tanpa error.
- [ ] **Step 5: Commit** `feat(api): add initial database schema`

### Task 4: Seed data demo

**Files:**
- Create: `api/scripts/seedDemo.js`, `api/scripts/seedDemo.csv.js`
- Test: `api/scripts/seedDemo.test.js`

**Interfaces:**
- Consumes: `createPool`, `withTransaction` (Task 3)
- Produces: `seedDemo(pool, seedDir: string) -> Promise<Record<tableName, rowCount>>`, npm script `seed:demo` yang memakai `ds/output/sintetis/seed_web` relatif ke root repo.

- [ ] **Step 1: Tulis tes** di `boja_test` (migrate fresh, lalu `seedDemo`):
  - Jumlah baris: produk 23, pemesan 12, bahan 22, resep_bahan 72, pesanan 238, pesanan_baris 2413, pembayaran 237, pengaturan 11, forecast 13.
  - `select kode from pemesan order by kode limit 1` → `'0001'` (teks, nol tetap).
  - `select nilai from pengaturan where kunci = 'hariKerja'` → array JS `[1,2,3,4,5,6]`, bukan string.
  - `select nilai from pengaturan where kunci = 'gilingKgPerHari'` → `30`.
  - Sel kosong menjadi `NULL`: `produksi_baris.jadi` NULL semua.
  - Menjalankan `seedDemo` dua kali tidak error dan jumlah tetap sama (kosongkan semua tabel transaksi dulu dalam satu transaksi, lalu isi ulang).
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Implementasikan.** Urutan tabel sesuai `seed_web/README.md` "Urutan impor". Parsing pakai `csv-parse` dengan `cast: false` (semua teks); konversi ke tipe dilakukan Postgres (`$1::jsonb`, `$1::int`) supaya nol depan aman. String kosong → `null`. Kosongkan tabel dengan `TRUNCATE … RESTART IDENTITY CASCADE` — trigger append-only tidak menahan TRUNCATE; tulis komentar *kenapa* itu boleh (seed demo, K4).
- [ ] **Step 4: Jalankan** tes, harus PASS. Lalu `npm run migrate -w api && npm run seed:demo -w api` di `boja_dev`.
- [ ] **Step 5: Commit** `feat(api): add demo seed from synthetic dataset`

### Task 5: Autentikasi admin

**Files:**
- Create: `api/src/modules/auth/auth.routes.js`, `auth.schema.js`, `auth.service.js`, `api/src/shared/requireAuth.js`, `api/scripts/hashPassword.js`
- Modify: `api/src/app.js` (pasang route auth, lalu `requireAuth` untuk semua route lain kecuali `/health` dan `/api/docs`)
- Test: `api/src/modules/auth/auth.test.js`

**Interfaces:**
- Consumes: `Config` (Task 2), `HttpError`
- Produces:
  - `POST /api/v1/auth/masuk { username, password }` → 200 `{ data: { username } }` + cookie `sid`. Salah → 401 `{ code: "UNAUTHORIZED", message: "Username atau sandi salah." }`.
  - `POST /api/v1/auth/keluar` → 204, cookie dihapus.
  - `GET /api/v1/auth/saya` → 200 `{ data: { username } }` atau 401.
  - `requireAuth(config)` middleware → isi `req.user = { sub }`.
  - npm script `hash-password` (membaca sandi dari argumen, mencetak hash bcrypt).

Konstanta di `auth.service.js`: `BCRYPT_COST = 12`, `SESSION_COOKIE_NAME = "sid"`. Di `auth.routes.js`: `LOGIN_MAX_FAILURES = 5`, `LOGIN_WINDOW_MS = 15 * 60 * 1000`.

- [ ] **Step 1: Tulis tes** (hash sandi uji dibuat di setup tes):
  - Masuk benar → 200, header `Set-Cookie` memuat `sid=`, `HttpOnly`, `SameSite=Lax`, `Path=/`.
  - Masuk dengan username salah dan sandi salah → keduanya 401 dengan `message` yang **sama persis**.
  - Body tanpa `password` → 400 `VALIDATION_ERROR` dengan `fields.password`.
  - 6 kali gagal berturut-turut → percobaan ke-6 mendapat 429 `LOGIN_LOCKED`, pesan "Terlalu banyak percobaan. Coba lagi dalam 15 menit.", ada header `Retry-After`.
  - `GET /auth/saya` dengan cookie valid → 200; tanpa cookie → 401 `"Sesi berakhir, silakan masuk lagi."`; token dengan `ver` lebih kecil dari `SESSION_VERSION` → 401.
  - `GET /api/v1/health` tetap 200 tanpa cookie.
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Implementasikan** sesuai `rencana-teknis.md` §3.2 K1, K2, K5, K6, K9, K11. Perbandingan username memakai `crypto.timingSafeEqual` pada buffer dengan panjang disamakan. Cookie `Secure` hanya bila `config.isProduction`.
- [ ] **Step 4: Jalankan** tes, harus PASS.
- [ ] **Step 5: Commit** `feat(api): add single admin authentication`

### Task 6: Modul contoh `pengaturan` (pola untuk semua modul)

Ini modul acuan. Tulis rapi karena akan ditiru. Struktur file per modul:

```
modules/pengaturan/
  pengaturan.routes.js   express: baca req, panggil service, kirim res
  pengaturan.schema.js   Joi: bentuk body/query
  pengaturan.rules.js    logika murni (tanpa express/pg/joi)
  pengaturan.service.js  alur: transaksi, repo, catatan
  pengaturan.repo.js     SQL saja, kembalikan objek domain
  pengaturan.test.js
```

**Files:**
- Create: file di atas, `api/src/shared/catatanWriter.js`
- Modify: `api/src/app.js` (pasang router)
- Test: `api/src/modules/pengaturan/pengaturan.test.js`, `pengaturan.rules.test.js`

**Interfaces:**
- Consumes: `withTransaction` (Task 3), `requireAuth` (Task 5), `validationError`
- Produces:
  - `PENGATURAN_FIELDS` di `pengaturan.rules.js`: **satu sumber** daftar kunci dan batasnya. Joi schema dibangun dari sini.
  - `pickChangedPengaturan(before: Pengaturan, patch: Partial<Pengaturan>) -> { sebelum, sesudah }` (hanya kunci yang nilainya benar-benar berubah; bandingkan array dengan nilai, bukan referensi).
  - `recordCatatan(db, { bagian, aksi, objekId, sebelum, sesudah, alasan, oleh }) -> Promise<void>` di `shared/catatanWriter.js`. Ini satu-satunya penulis tabel `catatan` (aturan §2.3); modul pesanan, produksi, dan gudang nanti memakainya juga.
  - `GET /api/v1/pengaturan` → 200 `{ data: Pengaturan }`, `Pengaturan` = objek 11 kunci (bentuk sama dengan `SET` di mockup).
  - `PATCH /api/v1/pengaturan { nilai: Partial<Pengaturan>, alasan: string }` → 200 `{ data: Pengaturan }`.

Batas validasi di `PENGATURAN_FIELDS`:

| Kunci | Aturan |
|---|---|
| `gramPerSachet` | angka > 0 |
| `kemasPerHari`, `masaSimpan`, `jarakProduksi`, `hariBikin` | bilangan bulat ≥ 1 |
| `gilingKgPerHari` | angka > 0 |
| `susutGiling` | angka ≥ 0 dan < 100 (persen) |
| `cadangan` | angka 0–100 (persen) |
| `kirimHari` | bilangan bulat ≥ 0 |
| `hariKerja` | array unik bilangan bulat 0–6, minimal 1 isi |
| `libur` | array unik tanggal `YYYY-MM-DD` |

- [ ] **Step 1: Tulis tes rules** (`pengaturan.rules.test.js`, tanpa database):
  - `pickChangedPengaturan({ gilingKgPerHari: 30, susutGiling: 10 }, { gilingKgPerHari: 40 })` → `{ sebelum: { gilingKgPerHari: 30 }, sesudah: { gilingKgPerHari: 40 } }`.
  - Nilai sama → `{ sebelum: {}, sesudah: {} }`.
  - `hariKerja` `[1,2,3]` vs `[1,2,3]` → tidak berubah.
- [ ] **Step 2: Tulis tes endpoint** (database `boja_test` hasil seed Task 4, sesi login):
  - `GET` → 200, `data.gilingKgPerHari === 30`, `data.hariKerja` = `[1,2,3,4,5,6]`.
  - `GET` tanpa cookie → 401.
  - `PATCH { nilai: { gilingKgPerHari: 40 }, alasan: "Mesin baru" }` → 200, `data.gilingKgPerHari === 40`, `data.susutGiling === 10`. Baris baru di `catatan`: `bagian = 'Pengaturan'`, `aksi = 'Angka dasar diubah'`, `sebelum = {"gilingKgPerHari":30}`, `sesudah = {"gilingKgPerHari":40}`, `alasan = 'Mesin baru'`, `oleh = 'admin'` (dari sesi, bukan body).
  - `PATCH` tanpa `alasan` → 400, `fields.alasan` = "Alasan wajib diisi."
  - `PATCH { nilai: { susutGiling: 100, hariKerja: [] }, alasan: "x" }` → 400 dengan **dua** field salah sekaligus (`abortEarly: false`).
  - `PATCH` dengan kunci tidak dikenal (`{ nilai: { kapasitasOven: 3 } }`) → 400.
  - `PATCH` dengan nilai sama → 200, jumlah baris `catatan` tidak bertambah.
  - Transaksi: dengan `vi.mock` pada `shared/catatanWriter.js` yang membuat `recordCatatan` melempar error, `PATCH` → 500 dan `GET` berikutnya masih `gilingKgPerHari === 30`.
- [ ] **Step 3: Jalankan** tes, harus gagal.
- [ ] **Step 4: Implementasikan.** Repo menyimpan per kunci (`UPDATE pengaturan SET nilai = $2 WHERE kunci = $1`). Service: `withTransaction` → baca → `pickChangedPengaturan` → jika ada perubahan, update + `recordCatatan`. Pesan validasi bahasa Indonesia siap tampil.
- [ ] **Step 5: Jalankan** tes, harus PASS.
- [ ] **Step 6: Commit** `feat(api): add pengaturan module as reference pattern`

### Task 7: Kontrak API, Swagger, dan penjaga batas modul API

**Files:**
- Create: `api/openapi.yaml`, `api/src/shared/apiDocs.js`, `api/eslint.config.js`, `api/.dependency-cruiser.cjs`
- Modify: `api/package.json` (scripts `lint`, `lint:boundaries`, `check` = lint + boundaries + test), `api/src/app.js`
- Test: `api/src/app.test.js` (tambah)

- [ ] **Step 1: Tambah tes**: `GET /api/docs` → 200 HTML tanpa sesi; `GET /api/docs/openapi.json` → JSON dengan path `/api/v1/pengaturan`, `/api/v1/auth/masuk`, `/api/v1/health`.
- [ ] **Step 2: Tulis `openapi.yaml`** untuk endpoint yang sudah ada saja, skema error dari Lampiran A.0 sebagai komponen yang dipakai ulang. Endpoint lain ditambah oleh modulnya masing-masing.
- [ ] **Step 3: ESLint** flat config: `no-magic-numbers` (abaikan -1, 0, 1, indeks array, nonaktif di tes), `n/no-process-env` (kecuali `src/config.js` dan `scripts/`), `id-denylist` untuk `data, info, item, obj, tmp, val, result, helper, util, manager`. Catatan: `data` di body respons `{ data }` adalah protokol Lampiran A.0, jadi aturan ini hanya untuk nama variabel, bukan properti. Di web, `data` dikeluarkan dari `id-denylist` karena `const { data } = useQuery()` adalah bentuk baku TanStack Query.
- [ ] **Step 4: dependency-cruiser** dengan aturan di "Aturan global › Batas modul (API)". Tambahkan satu file pelanggaran sementara, pastikan `npm run lint:boundaries` gagal, lalu hapus.
- [ ] **Step 5: Jalankan** `npm run check -w api`. Harus PASS.
- [ ] **Step 6: Commit** `chore(api): add openapi docs and boundary lint`

### Task 8: Web kerangka, token dari mockup, dan AppShell

**Files:**
- Create: `web/` dari template Vite React (JS), `web/vite.config.js` (proxy `/api` → `http://localhost:3000`), `web/src/styles/tokens.css`, `web/src/styles/index.css`, `web/public/icons.svg`, `web/src/shared/ui/Icon.jsx`, `web/src/app/navigation.js`, `web/src/app/AppShell.jsx`, `web/src/app/router.jsx`, `web/src/app/ThemeToggle.jsx`, `web/src/features/<halaman>/<Halaman>Page.jsx` untuk 10 halaman, `web/components.json` (shadcn, `tsx: false`)
- Test: `web/src/app/AppShell.test.jsx`

**Interfaces:**
- Produces:
  - `PRIMARY_NAV`, `SECONDARY_NAV` di `navigation.js`: `[{ path, label, shortLabel, icon }]`, diambil dari `NAV` dan `NAV_EXTRA` mockup. Path: `/` Beranda, `/pesanan` Pesanan, `/produksi` Produksi, `/gudang` Isi gudang, `/laporan` Laporan, `/perkiraan` Perkiraan, `/hitung` Hitung produksi, `/catatan` Catatan perubahan, `/pengaturan` Pengaturan, `/cara` Cara mencoba. `shortLabel` mengikuti `renderNav()` (contoh "Gudang").
  - `<Icon name="home" />` memakai sprite `icons.svg` yang disalin dari semua `<symbol id="i-…">` di mockup.
  - `<PageHeader eyebrow title />` di `web/src/shared/ui/` sesuai kelas `.hello` di mockup.

- [ ] **Step 1: Tulis tes AppShell** (Testing Library, `MemoryRouter` di `/pengaturan`):
  - Semua 10 label menu tampil.
  - Link "Pengaturan" punya `aria-current="page"`.
  - Tombol tema mengganti `document.documentElement.dataset.theme` dan menyimpan ke `localStorage` kunci `boja-theme` (sama dengan `setTheme()` mockup); kalau `localStorage` melempar error, tidak crash.
- [ ] **Step 2: Jalankan** `npm test -w web`, harus gagal.
- [ ] **Step 3: Token.** Salin blok `:root`, `@media (prefers-color-scheme: dark)`, dan `:root[data-theme="dark"]` dari mockup **apa adanya** ke `tokens.css`. Hex yang masih tertulis langsung di CSS mockup (mis. tombol utama, toast) dijadikan token baru dulu (`rencana-teknis.md` D.4). Petakan ke Tailwind v4 dengan `@theme inline` (`--color-brand: var(--brand)`, dst.) dan ke variabel shadcn (`--background: var(--bg)`, `--primary: var(--brand)`, dst.). Font Geist dan Geist Mono dari Google Fonts seperti mockup.
- [ ] **Step 4: AppShell** mengikuti struktur mockup (`#sideNav`, `#topNav`, `#bottomNav`, `#crumb` "Boja Factory / <halaman>"): sidebar di ≥1024 px, bottom nav 5 menu utama di ≤1023 px. Cek nilai jadi lewat DevTools *Computed* di mockup (`rencana-teknis.md` D.5 langkah 2), bukan aturan CSS pertama yang ditemukan. Halaman selain Pengaturan cukup `PageHeader` + teks "Bagian ini sedang dibangun."
- [ ] **Step 5: Jalankan** tes, harus PASS. Jalankan `npm run dev -w web`, bandingkan dengan mockup di lebar 375 px dan 1280 px, terang dan gelap.
- [ ] **Step 6: Commit** `feat(web): add app shell and design tokens from mockup`

### Task 9: Klien API, sesi, dan halaman Masuk

**Files:**
- Create: `web/src/shared/api/httpClient.js`, `web/src/shared/api/apiError.js`, `web/src/app/providers.jsx`, `web/src/app/RequireAuth.jsx`, `web/src/features/auth/LoginPage.jsx`, `web/src/features/auth/authApi.js`, `web/src/test/server.js` (MSW)
- Test: `web/src/features/auth/LoginPage.test.jsx`, `web/src/app/RequireAuth.test.jsx`

**Interfaces:**
- Produces:
  - `httpClient`: instance Axios, `baseURL: "/api/v1"`, `withCredentials: true`. Satu-satunya file yang meng-import axios.
  - `toApiError(error) -> { status, code, message, fields }`. Bila respons tidak berbentuk Lampiran A.0 (jaringan putus, server tidur), `message` = "Server belum bisa dihubungi. Coba lagi sebentar."
  - `onUnauthorized(handler)`: interceptor 401 (kecuali dari `/auth/masuk`) memanggil handler sekali.
  - `useCurrentAdmin()` (TanStack Query, `GET /auth/saya`), `useLogin()`, `useLogout()`.
  - `<RequireAuth>` membungkus semua route selain `/masuk`.

- [ ] **Step 1: Tulis tes** dengan MSW:
  - Buka `/pengaturan` tanpa sesi → diarahkan ke `/masuk?lanjut=%2Fpengaturan`.
  - Isi username/sandi benar → kembali ke `/pengaturan`.
  - `lanjut=https://contoh.com` atau `lanjut=//contoh.com` → setelah masuk ke `/`, bukan ke situs luar.
  - Sandi salah → pesan dari server ("Username atau sandi salah.") tampil, isian tidak terhapus.
  - Server 429 `LOGIN_LOCKED` → tombol Masuk nonaktif.
  - Saat request berjalan, tombol menampilkan status proses dan nonaktif.
  - Di halaman mana pun, respons 401 → cache query dibersihkan, toast "Sesi berakhir, silakan masuk lagi.", diarahkan ke `/masuk?lanjut=<path sekarang>`.
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Implementasikan** sesuai `rencana-teknis.md` §3.2 "Alur di frontend" langkah 1–4. Halaman Masuk memakai gaya `.card` dan `.input` mockup; mockup tidak punya layar masuk, jadi tidak menambah elemen di luar form, judul, dan pesan error.
- [ ] **Step 4: Jalankan** tes, harus PASS.
- [ ] **Step 5: Commit** `feat(web): add api client, session guard, and login page`

### Task 10: Komponen umpan balik bersama

**Files:**
- Create: `web/src/shared/ui/` → `Toaster.jsx` (sonner), `InlineError.jsx`, `Skeleton.jsx`, `EmptyState.jsx`, `StatusChip.jsx`, `ReasonDialog.jsx`, `NumberField.jsx`; `web/src/shared/copy/status.js`
- Test: `web/src/shared/ui/feedback.test.jsx`

**Interfaces:**
- Produces:
  - `STATUS_LABELS` di `status.js`: salinan persis `STATUS` mockup (`segera` "Segera dibuat", `perlu` "Perlu dibuat", `aman` "Aman", `lebih` "Kebanyakan", `belum` "Belum bisa diperkirakan", `belum-hitung` "Isi gudang belum dihitung", `rencana` "Sudah direncanakan") beserta kelas warnanya.
  - `<StatusChip status />`, `<InlineError message onRetry? />`, `<Skeleton />`, `<EmptyState title description action? />`.
  - `<ReasonDialog open title description onConfirm(alasan) onCancel />`: tombol konfirmasi nonaktif selama alasan kosong.
  - `<NumberField label unit hint flag? error? />`: format `id-ID`, `flag` menampilkan penanda "contoh" seperti `.flag` mockup.

Komponen di sini tidak tahu fitur apa pun. Varian baru ditambah di komponen, bukan kelas khusus di halaman (D.4 aturan 3).

- [ ] **Step 1: Tulis tes**: `StatusChip` untuk setiap kunci menampilkan label persis di atas; `ReasonDialog` memanggil `onConfirm("Mesin baru")` dan tombolnya nonaktif saat kosong; `InlineError` menampilkan tombol "Coba lagi" hanya bila `onRetry` ada; `NumberField` dengan `error` memasang `aria-invalid="true"` dan pesan terhubung lewat `aria-describedby`.
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Implementasikan** dengan primitive shadcn (`dialog`, `input`, `button`, `badge`, `skeleton`) yang di-style ulang lewat token.
- [ ] **Step 4: Jalankan** tes, harus PASS.
- [ ] **Step 5: Commit** `feat(web): add shared feedback components`

### Task 11: Fitur contoh Pengaturan › Angka dasar

**Files:**
- Create: `web/src/features/pengaturan/PengaturanPage.jsx`, `AngkaDasarTab.jsx`, `pengaturanApi.js`, `angkaDasarFields.js`
- Test: `web/src/features/pengaturan/AngkaDasarTab.test.jsx`

**Interfaces:**
- Consumes: `httpClient`, `toApiError` (Task 9); `NumberField`, `ReasonDialog`, `InlineError`, `Skeleton`, toast (Task 10)
- Produces: `usePengaturan()`, `useUpdatePengaturan()` (TanStack Query; sukses → invalidate `["pengaturan"]`).

`angkaDasarFields.js` = salinan array `F` dari `tabAngka()` mockup: kunci, label, satuan, "Dipakai untuk", dan penanda contoh (`gilingKgPerHari`, `susutGiling`, `jarakProduksi`, `hariBikin`). Ini label tampilan; aturan validasi tetap milik API.

- [ ] **Step 1: Tulis tes** dengan MSW:
  - Saat memuat → skeleton tampil; setelah itu 9 field dengan nilai dari server, field `gilingKgPerHari` bertanda "contoh".
  - Ubah "Giling per hari" ke 40 → klik Simpan → `ReasonDialog` muncul → isi "Mesin baru" → request `PATCH` membawa `{ nilai: { gilingKgPerHari: 40 }, alasan: "Mesin baru" }` (hanya field yang berubah) → toast berhasil.
  - Tombol Simpan nonaktif selama tidak ada perubahan, dan saat request berjalan.
  - Server 400 dengan `fields.susutGiling` → pesan merah di bawah field itu, nilai yang diketik tetap ada.
  - Server mati saat GET → `InlineError` dengan "Coba lagi", klik → request ulang.
  - Tab lain (Daftar pemesan & produk, Resep racikan, Unggah data pesanan, Kualitas perkiraan) tampil sebagai tab dengan label mockup, isinya "Bagian ini sedang dibangun."
- [ ] **Step 2: Jalankan** tes, harus gagal.
- [ ] **Step 3: Implementasikan.** Susunan dan teks mengikuti `pagePengaturan()` dan `tabAngka()`: eyebrow "Pengaturan", judul "Angka dasar, resep, dan data", kalimat pembuka "Ubah angka di sini dan semua halaman ikut berubah…", tab di laptop dan `<select>` di HP. Hari kerja ikut ditampilkan dan bisa diubah (urutan Sen–Min seperti mockup). Teks "Libur: …" dibentuk dari `libur` server, bukan tanggal tetap.
- [ ] **Step 4: Jalankan** tes, harus PASS. Uji manual lewat `npm run dev`: ubah angka, muat ulang halaman, angka tetap.
- [ ] **Step 5: Commit** `feat(web): add pengaturan angka dasar as reference feature`

### Task 12: Penjaga batas modul web

**Files:**
- Create: `web/eslint.config.js` (tambah aturan), `web/.dependency-cruiser.cjs`
- Modify: `web/package.json` (scripts `lint`, `lint:boundaries`, `check`)

- [ ] **Step 1: Aturan** sesuai "Aturan global › Batas modul (Web)", ditambah `no-restricted-syntax` yang menolak literal warna hex (`/#[0-9a-fA-F]{3,8}\b/`) di `src/**/*.jsx`.
- [ ] **Step 2: Uji aturannya**: buat sementara impor `features/auth` dari `features/pengaturan`, pastikan `npm run lint:boundaries -w web` gagal, lalu hapus.
- [ ] **Step 3: Jalankan** `npm run check` di root. Harus PASS.
- [ ] **Step 4: Commit** `chore(web): add boundary lint`

### Task 13: CI, konfigurasi deploy, dan dokumentasi serah terima

**Files:**
- Create: `.github/workflows/ci.yml`, `web/netlify.toml`, `render.yaml`, `api/README.md`, `web/README.md`, `AGENTS.md` (diabaikan git)
- Modify: `README.md`

- [ ] **Step 1: CI.** Satu workflow pada push dan pull request: Node dari `.nvmrc`, service `postgres:16` dengan database `boja_test`, `npm ci`, `npm run check`, `npm run build -w web`.
- [ ] **Step 2: Deploy config.**
  - `web/netlify.toml`: base `web`, build `npm run build`, publish `dist`; redirect `/api/*` → `<URL Render>/api/:splat` status 200 **sebelum** fallback SPA `/*` → `/index.html` 200. URL Render belum ada; tulis `https://GANTI-DENGAN-URL-RENDER.onrender.com` dan jelaskan di README bahwa nilai ini diisi setelah deploy API pertama.
  - `render.yaml`: web service Node, `rootDir: api`, build `npm ci`, start `npm run migrate && npm start`, health check `/api/v1/health`, env dari §3.2 dengan `sync: false` untuk rahasia.
- [ ] **Step 3: README root** (bahasa Indonesia, tanpa menyebut alat bantu AI): masalah yang diselesaikan, struktur folder, prasyarat (Node 22, Docker), langkah menjalankan lokal (`docker compose up -d`, `cp api/.env.example api/.env`, `npm install`, `npm run migrate -w api`, `npm run seed:demo -w api`, `npm run dev`), akun demo, cara ganti sandi (K17), daftar perintah, dan sumber data (dataset sintetis di `ds/`).
- [ ] **Step 4: `api/README.md`**: cara menambah modul baru dengan meniru `pengaturan` (6 file, langkah tes dulu), aturan batas modul, cara menambah endpoint ke `openapi.yaml`. **`web/README.md`**: cara menambah fitur baru dengan meniru `features/pengaturan`, memakai token dan komponen `shared/ui`, mengambil teks dari mockup.
- [ ] **Step 5: `AGENTS.md`** (tidak di-commit): ringkasan "Aturan global" dokumen ini, perintah `npm run check`, dan larangan trailer/jejak alat bantu di commit.
- [ ] **Step 6: Verifikasi** dari clone bersih: ikuti README root langkah demi langkah sampai bisa masuk dan mengubah Angka dasar. `git status` tidak menunjukkan `AGENTS.md`. `git log --format=%B | grep -iE 'co-authored|generated|claude|gpt|codex'` kosong.
- [ ] **Step 7: Commit** `chore: add ci, deploy config, and handoff docs`

---

## Peta lanjutan untuk tim FS

Setelah starter selesai, kerjakan modul berikut dengan pola yang sama (API: 6 file per modul; Web: satu folder `features/<nama>`). Urutan dan rincian tugas ada di `docs/checklist-pengembangan.md`.

| Urutan | Modul API → halaman web | Checklist | Catatan penting |
|---|---|---|---|
| 1 | `master` (produk, pemesan, bahan, resep) → tab Daftar & Resep | MVP 2 | Pakai `recordCatatan` untuk perubahan |
| 2 | `unggah` → tab Unggah data pesanan | MVP 3 | Batas 5 MB, cek ekstensi dan magic bytes (K15) |
| 3 | `shared/mlClient.js` + `perkiraan` → Perkiraan | MVP 4 | Satu-satunya file yang memanggil FastAPI (satu service). Timeout → `ML_TIMEOUT`, baca run terakhir dari DB saat FastAPI tidur |
| 4 | `gudang` (+ view `v_isi_gudang`) → Isi gudang | MVP 5 | Isi gudang dihitung, tidak disimpan (§2.3) |
| 5 | `saran` → Beranda | MVP 5 | Rumus di `saran.rules.js`, diuji dengan `ds/output/sintetis/uji_rumus.json` dan contoh manual (3.000 / 1.000 → 1.500) |
| 6 | `hitung` → Hitung produksi | MVP 6 | Baca `gilingKgPerHari` dan `susutGiling` dari `pengaturan`, jangan konstanta |
| 7 | `laporan` → Laporan | MVP 7 | |
| 8 | `ai` → panel Tanya AI | MVP 8 | Lewat `mlClient`, simpan `ai_riwayat` |
| 9 | `pesanan`, `produksi`, `catatan` → halaman masing-masing | MS1 | Pesanan dicatat di aplikasi sesuai mockup; tanpa DELETE, koreksi/batal dengan alasan |

Modul tidak saling meng-import. Kalau `saran` butuh isi gudang dan perkiraan, `saran.repo.js` membaca tabel/view yang diperlukan langsung dengan SQL-nya sendiri, bukan memanggil service modul lain. Logika yang dipakai lebih dari dua modul baru dipindah ke `shared/`.
