# Jawaban FS untuk Pertanyaan AE

Diperbarui 20 Des 2026 berdasarkan implementasi repo `fs` (branch `perbaikan-ui-dan-aksi-ai`). Semua usul FS yang disetujui sudah diterapkan di Express beserta tes unit, integrasi, dan kontrak mock.

## Jawaban per nomor (FS)

| # | Status | Jawaban FS | Bukti / lokasi kode FS |
|---|---|---|---|
| **FS-1** | **Selesai** | Pengenalan entitas sudah dipindah ke `POST /extract` lewat `mlClient.extractEntities`. Logika pencocokan lama dipindah ke `mockExtract.rules.js` khusus mode mock. | `api/src/modules/ai/ai.service.js`, `api/src/shared/mlClient/httpMlClient.js`, `api/src/shared/mlClient/mockExtract.rules.js` |
| **FS-2** | **Selesai** | `jumlah` dan `periode` berupa list diterima. Express mengambil item pertama yang valid (`buildFilterFromExtraction`). | `api/src/modules/ai/ai.rules.js` |
| **FS-3** | **Selesai** | Bentuk `ambigu[]`: `[{ jenis: "produk"\|"pemesan", kandidat: [id, ...] }]`. Express memetakan ID kandidat ke nama dan mengembalikan `status: "tanya_balik"` beserta `pilihan`. | `api/src/modules/ai/ai.rules.js`, `api/src/modules/ai/ai.service.js` |
| **FS-4** | **Selesai** | `label` dari `periode[0]` disimpan sebagai `periodeLabel` di `ai_riwayat.filter` (setelah redaksi rahasia resep). | `api/src/modules/ai/ai.rules.js`, `api/src/modules/ai/ai.service.js` |
| **FS-5** | **Selesai** | Aturan tanggal WIB: minggu Senin–Minggu, `N bulan terakhir` selaras kalender, bulan tanpa tahun = tahun ini. | `api/src/shared/mlClient/mockExtract.rules.js`, `api/src/modules/laporan/laporan.rules.js` |
| **FS-6** | **Selesai** | Master dikirim di setiap request `/extract`: `produk` (`{ id, nama, alias: string[] }`) dan `pemesan` (`{ id, nama, area }`), **tanpa resep** dan sudah melewati redaksi. | `api/src/modules/ai/ai.rules.js`, `api/src/modules/ai/ai.service.js` |
| **FS-7** | **Selesai** | `/ask` menerima `skor` opsional dari `/classify` (tidak dikirim bila admin memilih `intent` langsung). `502 AI_ERROR` dipetakan khusus di `mlErrors.js` dan diteruskan sebagai `502 AI_ERROR` (juga mencatat `status: "gagal"` di `ai_riwayat`). Mock mendukung `ML_MOCK_SKENARIO=ai-gagal`. | `api/src/shared/mlClient/mlErrors.js`, `api/src/shared/mlClient/mockMlClient.js`, `api/src/config.js`, `api/src/modules/ai/ai.service.js` |
| **FS-8** | **Selesai** | Bentuk pasti `konteks` per intent (`data_produksi`, `data_perkiraan`, `data_bisnis`, `cara_sop`) didokumentasikan lengkap di bagian bawah dokumen ini agar Tahap K dapat menyusun template per intent. | `api/src/modules/ai/ai.repo.js` |
| **FS-9** | **Selesai** | Endpoint `GET /api/v1/perkiraan/:id/penjelasan` sudah dibuat dan memanggil FastAPI `POST /explain` dengan `tren: { arah, persen, label }`. Produk `data_kurang` langsung dijawab tanpa memanggil `/explain`. | `api/src/modules/perkiraan/perkiraan.routes.js`, `api/src/modules/perkiraan/perkiraan.service.js` |
| **FS-10** | **Selesai** | Endpoint `GET /api/v1/laporan/insight` sudah dibuat dan memanggil FastAPI `POST /insight`. Agregat mingguan Senin–Minggu dihitung di Express dan **minggu kosong eksplisit diisi `qty: 0`**. | `api/src/modules/laporan/laporan.rules.js`, `api/src/modules/laporan/laporan.repo.js`, `api/src/modules/laporan/laporan.service.js`, `api/src/modules/laporan/laporan.routes.js` |
| **FS-11** | **Tidak ada bentrok** | Batas global berlaku (body 2 MB / `413`, `/classify` 1–500 huruf, `/docs` ditutup di production, `/health` `{ ok, modelForecast, modelIntent }`). Express membatasi pertanyaan 1–500 karakter. | `api/src/modules/ai/ai.schema.js`, `api/src/shared/mlClient/httpMlClient.js` |
| **FS-12** | **Selesai** | `classification.aksi === 'tanya_balik'` atau `skor < 0.6` langsung menghasilkan `status: "tanya_balik"` beserta `pilihan`, tanpa memanggil `/extract` maupun `/ask`. | `api/src/modules/ai/ai.service.js` |
| **FS-13** | **Selesai** | Route `GET /api/v1/bot/ringkas` dan `POST /api/v1/bot/tanya` sudah terpasang dengan auth `X-Bot-Key` + `X-Telegram-Chat-Id`, pelaku `telegram:<chat_id>`, halaman `telegram`, rate limit 20/menit, dan blokir tulis `403` untuk role `bot`. | `api/src/modules/ai/bot.routes.js`, `api/src/modules/ai/bot.service.js`, `api/src/modules/ai/bot.schema.js`, `api/src/modules/index.js`, `api/src/app.js` |
| **FS-14** | **Selesai** | Untuk `cara_sop`, Express melewati `/extract` dan mengirim `konteks: {}` ke `POST /ask` agar FastAPI mencari sendiri di `panduan/`. | `api/src/modules/ai/ai.service.js` |
| **FS-15** | **Selesai** | Nama kanonis yang dipakai Express dan ditulis di `docs/rencana-teknis.md` A.14 serta `api/openapi.yaml` adalah `/classify` dan `/extract`. Alias `/intent` dan `/parse-order` tetap boleh hidup. | `api/src/shared/mlClient/httpMlClient.js`, `docs/rencana-teknis.md` |
| **FS-16** | **Selesai** | `template_guard` dari `/ask`, `/explain`, dan `/insight` dipetakan ke `templateGuard: boolean` pada respons Express sebagai field tambahan opsional. | `api/src/shared/mlClient/httpMlClient.js`, `api/src/modules/ai/ai.service.js`, `api/openapi.yaml` |

## Catatan untuk bagian lain

- **DS-3:** Express sudah menyediakan agregat mingguan Senin–Minggu per produk lengkap dengan `qty: 0` untuk minggu kosong (`buildWeeklySeries`).
- **T-1 s.d. T-7:** Menunggu koordinasi seluruh tim (dokumen penyedia LLM, koreksi angka di notebook, aturan commit bertanda tangan, kelengkapan `panduan/`, dan uji live **T-6**).

---

## Lampiran Kontrak API Lengkap

### 1. Express → FastAPI (AE/ML)

- **Auth:** header `X-Internal-Key: <ML_INTERNAL_KEY>` (wajib di semua endpoint ML).
- **Batas global:** body maks 2 MB (`413`), `/classify` teks 1–500 huruf, `/docs` ditutup di production.
- **Pemetaan error di Express (`api/src/shared/mlClient/mlErrors.js`):**
  - `422` dari FastAPI → `500 INTERNAL` (dianggap bug kontrak)
  - `429 AI_QUOTA` → `429 AI_QUOTA`
  - `502 AI_ERROR` → `502 AI_ERROR`
  - `503` / koneksi gagal → `503 ML_UNAVAILABLE`
  - Timeout / `504 AI_TIMEOUT` pada `/ask`, `/explain`, `/insight` → `504 AI_TIMEOUT`
  - Timeout pada `/health`, `/forecast`, `/classify`, `/extract` → `504 ML_TIMEOUT`

#### `GET /health`
Response `200`:
```json
{ "ok": true, "modelForecast": "holt-v3", "modelIntent": "tfidf-logreg-v2" }
```

#### `POST /forecast`
Request:
```json
{ "orders": [{ "tanggal": "2026-11-26", "produk_id": "AL", "qty": 1000 }], "horizon_hari": 30, "model": "auto" }
```
Response `200`:
```json
{
  "model": "holt",
  "data_sampai": "2026-12-12",
  "metrik": { "mae": 640, "wape": 0.21, "pembanding": [{ "model": "ma3", "mae": 910 }] },
  "hasil": [{ "produk_id": "AL", "perkiraan": 3500, "bawah": 2800, "atas": 4300, "mae": 600, "tren": "naik", "status": "ok" }]
}
```

#### `POST /classify` (alias `/intent`)
Request: `{ "text": "brp kg jahe buat produksi ini?" }` (teks sudah disamarkan dari rahasia resep).
Response `200`:
```json
{ "intent": "data_produksi", "skor": 0.91, "model": "tfidf-logreg-v2", "aksi": "jawab", "pilihan": [] }
```
Saat ambigu: `{ "intent": null, "skor": 0.5, "model": "...", "aksi": "tanya_balik", "pilihan": ["data_produksi", "data_perkiraan"] }`.

#### `POST /extract` (alias `/parse-order`)
Request:
```json
{
  "text": "Omzet Rempah Pagi bulan lalu di Kedai Purnama?",
  "hari_ini": "2026-12-20",
  "produk": [{ "id": "AL", "nama": "Jamu Rempah Pagi", "alias": ["rempah unggulan"] }],
  "pemesan": [{ "id": "uuid", "nama": "Kedai Purnama", "area": "Palembang" }]
}
```
Response `200`:
```json
{
  "produk_id": "AL",
  "pemesan_id": "uuid",
  "area": "Palembang",
  "periode": [{ "dari": "2026-11-01", "sampai": "2026-11-30", "label": "bulan lalu" }],
  "jumlah": [{ "nilai": 1500, "satuan": "sachet" }],
  "ambigu": [{ "jenis": "produk", "kandidat": ["KA", "ZZ"] }]
}
```
Catatan: `alias` dikirim sebagai array string; data resep tidak pernah dikirim ke `/extract`.

#### `POST /ask`
Request:
```json
{
  "pertanyaan": "Kenapa Rempah Pagi harus dibuat 2.500?",
  "halaman": "beranda",
  "intent": "data_produksi",
  "skor": 0.93,
  "konteks": {}
}
```
`skor` opsional (dihilangkan bila admin memilih `intent` langsung setelah `tanya_balik`).
Response `200`:
```json
{
  "intent": "data_produksi",
  "skor": 0.93,
  "jawaban": "Rempah Pagi perlu dibuat 2.500 sachet karena ...",
  "sumber": ["saran-produksi", "pengaturan"],
  "status": "ok",
  "model": "glm",
  "template_guard": false
}
```
Error: `429 AI_QUOTA`, `502 AI_ERROR`, `504 AI_TIMEOUT`.

#### `POST /explain`
Request:
```json
{
  "produk_id": "AL",
  "nama": "Rempah Pagi",
  "perkiraan": 4500,
  "bawah": 3000,
  "atas": 6000,
  "mae": 500,
  "tren": { "arah": "naik", "persen": 12, "label": "naik dari biasanya" },
  "riwayat": [{ "bulan": "2026-11", "sachet": 4000 }],
  "faktor": []
}
```
Response `200`:
```json
{
  "penjelasan": "Perkiraan naik karena tren 3 bulan terakhir naik.",
  "faktor": ["Tren naik: +12%"],
  "sumber": ["perkiraan"],
  "status": "ok",
  "model": "glm",
  "template_guard": false
}
```
Error: `429 AI_QUOTA`, `502 AI_ERROR`, `504 AI_TIMEOUT`.

#### `POST /insight`
Request (minggu Senin–Minggu; minggu tanpa pesanan eksplisit `qty: 0`):
```json
{
  "mingguan": [
    { "minggu": "2026-12-07", "produk_id": "AL", "nama": "Rempah Pagi", "qty": 0 },
    { "minggu": "2026-12-14", "produk_id": "AL", "nama": "Rempah Pagi", "qty": 800 }
  ]
}
```
Response `200`:
```json
{
  "ringkasan": "Pesanan Rempah Pagi meningkat dibanding minggu sebelumnya.",
  "temuan": [{ "produk_id": "AL", "jenis": "naik", "pesan": "Naik 3 minggu beruntun" }],
  "sumber": ["pesanan"],
  "status": "ok",
  "model": "glm",
  "template_guard": false
}
```
Error: `429 AI_QUOTA`, `502 AI_ERROR`, `504 AI_TIMEOUT`.

---

### 2. Bentuk Persis `konteks` per Intent (FS-8 / Tahap K)

Semua nilai `konteks` melewati `redactRecipeContent` sebelum dikirim ke FastAPI. Resep tidak pernah dikirim.

- **`data_produksi`** (`buildKonteksProduksi`):
  ```json
  {
    "saran": [{
      "produkId": "AL", "nama": "Rempah Pagi", "isi": 800, "perkiraan30": 4500, "dalamProses": 0,
      "status": "segera", "perHari": 150, "cukupHari": 5.3, "target": 3135, "batasSimpan": 4500, "perlu": 2500, "mulaiDalamHari": 1
    }],
    "hitung": { "totalSachet": 1500, "bubukKg": 7.5, "mentahKg": 8.3 },
    "pengaturan": { "jarakProduksi": 15, "hariBikin": 4, "cadangan": 10, "masaSimpan": 30, "kemasPerHari": 2500 }
  }
  ```
  (`hitung` hanya ada bila `filter.produkId` dan `filter.jumlah` valid.)

- **`data_perkiraan`** (`buildKonteksPerkiraan`):
  ```json
  {
    "perkiraan": [{
      "produkId": "AL", "nama": "Rempah Pagi", "perkiraan": 4500, "bawah": 3000, "atas": 6000,
      "tren": "naik", "periodeMulai": "2026-12-01", "periodeSelesai": "2026-12-30"
    }],
    "faktor": [],
    "polaPemesan": [{
      "pemesanId": "uuid", "nama": "Kedai Purnama", "jumlahNota": 6, "riwayat": ["2026-10-02", "2026-11-01"],
      "jarakMin": 18, "jarakMaks": 33, "jarakRata": 25, "terakhir": "2026-11-21", "berikutnya": "2026-12-16",
      "rataSachet": 4200, "pola": "teratur"
    }]
  }
  ```

- **`data_bisnis`** (`buildKonteksBisnis`):
  ```json
  {
    "ringkasan": { "nota": 4, "omzet": 12500000, "piutang": 2000000 },
    "pesanan": [{
      "id": "uuid", "no": "031", "tanggal": "2026-12-15", "pemesan": "Kedai Purnama",
      "statusBayar": "sebagian", "total": 5000000, "pembayaran": 3000000
    }]
  }
  ```
  (`pesanan` maksimal 20 baris terbaru, tanpa nomor HP.)

- **`cara_sop`**: `{}` (FastAPI mencari potongan sendiri dari `panduan/`).
- **`data_resep`**: dijawab lokal di Express dari `resep_bahan` (`status: "template"`, `sumber: ["resep"]`), **tidak pernah memanggil `/ask`**.
- **`luar`** / skor `< 0.6` / `aksi === "tanya_balik"`: ditolak atau tanya balik langsung di Express, tidak memanggil `/extract` maupun `/ask`.

---

### 3. Endpoint Express (AE Bot / FE → Express)

Dokumentasi OpenAPI lengkap tersedia di `api/openapi.yaml` (`/api/docs`).

#### `GET /api/v1/bot/ringkas`
- **Auth:** cookie sesi admin **atau** `X-Bot-Key: <BOT_INTERNAL_KEY>` + `X-Telegram-Chat-Id: <angka>`.
- **Response `200`:**
  ```json
  {
    "data": {
      "tanggal": "2026-12-20",
      "ringkasan": "Ringkasan 2026-12-20: 1 racikan perlu dibuat (Rempah Pagi 2500 (segera)).",
      "perluDibuat": [{ "produkId": "AL", "nama": "Rempah Pagi", "perlu": 2500, "status": "segera", "mulaiDalamHari": 0 }]
    }
  }
  ```
- **Error:** `401 UNAUTHORIZED` (tanpa kunci, kunci salah, atau `X-Telegram-Chat-Id` bukan angka).

#### `POST /api/v1/bot/tanya`
- **Auth:** cookie sesi admin **atau** `X-Bot-Key` + `X-Telegram-Chat-Id`. Rate limit 20 permintaan/menit.
- **Request:** `{ "pertanyaan": "Berapa bahan produksi hari ini?", "intent": "data_produksi" }` (`intent` opsional).
- **Response `200`:** sama dengan `POST /api/v1/ai/tanya` (`{ data: { id, intent, skor, status, jawaban, sumber, templateGuard?, pilihan?, usulan?, latensiMs } }`). Tercatat di `ai_riwayat` dengan `oleh = "telegram:<chat_id>"` dan `halaman = "telegram"`.
- **Error:** `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `429 RATE_LIMITED` / `AI_QUOTA`, `502 AI_ERROR`, `503 ML_UNAVAILABLE`, `504 AI_TIMEOUT`.
- **Akses bot lain yang sudah tersedia:** `POST /api/v1/ai/tanya` dan `GET /api/v1/saran-produksi`. Semua endpoint tulis lain menolak role `bot` dengan `403 FORBIDDEN`.

#### `GET /api/v1/perkiraan/:id/penjelasan`
- **Auth:** cookie sesi admin.
- **Response `200`:** `{ data: { produkId, nama, perkiraan, bawah, atas, tren: { arah, persen, label }, penjelasan, faktor, sumber, status, templateGuard } }`. Jika produk belum cukup data, `status: "data_kurang"` tanpa memanggil `/explain`.
- **Error:** `401`, `404`, `429 AI_QUOTA`, `502 AI_ERROR`, `503 ML_UNAVAILABLE`, `504 AI_TIMEOUT`.

#### `GET /api/v1/laporan/insight?dari=&sampai=&jenis=sachet&pemesanId=`
- **Auth:** cookie sesi admin.
- **Response `200`:** `{ data: { ringkasan, temuan, mingguan, sumber, status, templateGuard } }`. Jika tidak ada pesanan pada periode, `status: "data_kurang"` tanpa memanggil `/insight`.
- **Error:** `400 VALIDATION_ERROR`, `401`, `429 AI_QUOTA`, `502 AI_ERROR`, `503 ML_UNAVAILABLE`, `504 AI_TIMEOUT`.

---

## Status tindak lanjut FS

Semua perubahan kode, kontrak OpenAPI (`api/openapi.yaml`), Lampiran A.14 (`docs/rencana-teknis.md`), dan tes mock/kontrak di sisi FS sudah selesai. Yang tersisa hanya **T-6**: sesi uji ujung ke ujung (live) bersama FastAPI AE dan API key LLM sungguhan memakai:
```bash
ML_CONTRACT_URL=<url-fastapi-ae> ML_CONTRACT_KEY=<internal-key> npm run test:contract -w api
```
