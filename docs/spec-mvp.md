# Spec MVP FS: urutan task untuk agen

Dokumen ini adalah daftar task MVP yang dikerjakan satu per satu. Rincian tidak ditulis ulang di sini. Setiap task menunjuk ke sumber kebenarannya:

| Hal | Sumber |
|---|---|
| Rumus saran & hitung | `rencana-teknis.md` §3.1, contoh angka §2.5, fixture `api/test/fixtures/uji_rumus.json` |
| Aturan data (isi gudang dihitung, catatan append-only, alasan wajib) | `rencana-teknis.md` §2.3 |
| Endpoint, request, response, error | `api/openapi.yaml` (diturunkan dari `rencana-teknis.md` Lampiran A) |
| Keamanan (batas upload, rate limit, kunci ML) | `rencana-teknis.md` §3.2 |
| Halaman & komponen | `rencana-teknis.md` §4.2, tampilan `docs/ref/*.png`, teks `<fitur>.copy.js` |
| Butir uji per fitur | `checklist-pengembangan.md` bagian MVP n, sudah tersalin sebagai `it.todo` |
| Aturan kode | `AGENTS.md`, `rencana-implementasi-fs.md` (Aturan global & keterbacaan) |

Kalau spec ini bertentangan dengan sumber di atas, sumber yang menang. Kalau sumber saling bertentangan atau tidak menjawab, **berhenti dan tanya**. Jangan menebak angka, nama kolom, atau teks UI.

## Keadaan awal

Starter (Task 1–18) sudah selesai: auth, `pengaturan`, klien ML dengan mode mock, generator, dan kit MVP. Setiap modul MVP sudah punya route stub yang membalas `501`, validasi Joi untuk bentuk request, halaman kerangka, mock MSW, serta `it.todo`. Tes rumus juga sudah ada, tetapi masih `describe.skip`.

## Cara mengerjakan satu task

1. Baca sumber yang ditunjuk task. Buka `docs/ref/<halaman>-375-light.png` dan `-1280-light.png`.
2. Hapus `.skip` pada tes yang relevan. Ubah `it.todo` milik task menjadi tes sungguhan, lalu pastikan tes itu gagal.
3. Ganti stub 501 dengan implementasi: `routes → schema → service → rules (logika murni) → repo (SQL)`, mengikuti pola modul `pengaturan`.
4. Isi halaman: ganti `EmptyState "Bagian ini sedang dibangun."` dengan komponen nyata. Pakai `shared/ui` yang sudah ada sebelum membuat komponen baru.
5. `npm run check` di root harus hijau. Lalu commit per task dengan Conventional Commits (lihat `AGENTS.md`).

**Satu task = satu PR.** Jangan menyentuh modul task lain.

## Definition of done (berlaku di semua task)

- Semua `it.todo` milik task sudah menjadi tes yang lulus. Tidak ada `.skip` tersisa di modul itu.
- Endpoint sesuai `openapi.yaml` persis. Kalau kontrak terpaksa berubah, `openapi.yaml` ikut diubah di PR yang sama, dengan alasannya.
- Setiap aksi di halaman punya keadaan proses (skeleton/spinner), berhasil (toast), dan gagal (`InlineError` atau toast dengan pesan dari mockup).
- Halaman dicek di lebar 375 px dan 1280 px, tema terang dan gelap, lalu dibandingkan dengan `docs/ref/`.
- Tidak ada angka nyasar. Angka yang bisa diatur admin dibaca dari `pengaturan`.
- Tidak ada `DELETE` route. Perubahan data master ditulis ke `catatan` lewat `catatanWriter` dalam transaksi yang sama.

## Task

### M1. Master: produk, pemesan, bahan, resep
- **Sumber:** checklist MVP 2; `openapi.yaml` `/produk*`, `/pemesan`, `/produk/{id}/resep`
- **API:** modul `master`. `PATCH` dan `PUT resep` wajib `alasan` dan menulis `catatan`.
- **Web:** Pengaturan → tab Daftar pemesan & produk, tab Resep racikan.
- **Selesai bila:** produk/pemesan bisa ditambah dan diubah; resep tersimpan dalam gram per sachet; kode produk duplikat → `409 CONFLICT`.

### M2. Unggah riwayat pesanan
- **Sumber:** checklist MVP 3; `/unggahan`; §3.2 K15; fixture `api/test/fixtures/unggahan/`
- **API:** modul `unggah`. Maks 5 MB, `.xlsx/.csv`, cek ekstensi **dan** magic bytes, file diproses di memori. Baris valid masuk `pesanan` + `pesanan_baris` dalam satu transaksi. Baris gagal dilaporkan per nomor baris + alasan di `unggahan.galat`.
- **Web:** Pengaturan → tab Unggah data pesanan.
- **Selesai bila:** tiga fixture salah menghasilkan pesan yang jelas (`422 UPLOAD_INVALID`); file sintetis `ds/output/sintetis/pesanan_bersih.csv` masuk tanpa gagal.

### M3. Perkiraan
- **Sumber:** checklist MVP 4; `/perkiraan*`; Peta lanjutan baris 3 di `rencana-implementasi-fs.md`
- **API:** modul `perkiraan`. `refresh` memanggil `mlClient.requestForecast` lalu menyimpan `forecast_run` + `forecast`. `GET` selalu membaca run terakhir dari DB, jadi tetap jalan saat FastAPI mati.
- **Web:** halaman Perkiraan + tab Kualitas perkiraan. Kalau `model === "mock"`, tampilkan label "Perkiraan contoh, belum dari model DS".
- **Selesai bila:** dengan `ML_MOCK_SKENARIO=mati`, refresh → `503 ML_UNAVAILABLE` dan halaman masih menampilkan run lama.

### M4. Gudang
- **Sumber:** checklist MVP 5 (bagian gudang); `/gudang*`; §2.3 baris pertama
- **API:** migrasi baru view `v_isi_gudang` (di MVP cukup: hitung rak terakhir − pesanan sesudahnya; produksi menyusul di MS1). `POST hitung-rak`: kalau ada selisih dengan catatan sistem, `alasan` wajib.
- **Web:** halaman Isi gudang (`StockCountForm`, `LastCountInfo`, `ReasonDialog`).
- **Selesai bila:** isi gudang tidak pernah disimpan sebagai kolom angka; skenario `gudang-belum-dihitung` tampil sebagai belum dihitung.

### M5. Saran produksi (fitur inti 1)
- **Sumber:** checklist MVP 5 (bagian saran); `/saran-produksi`; §3.1
- **API:** isi `saran.rules.js` → `calculateSaran`. Hapus `describe.skip`; semua kasus `uji_rumus.json` harus lulus. `saran.repo.js` membaca `v_isi_gudang` dan `forecast` dengan SQL sendiri, tanpa mengimpor modul lain.
- **Web:** Beranda (`GreetingSummary`, `PlanList`, `WhyPanel`, `UpcomingOrders`).
- **Selesai bila:** contoh §2.5 (perkiraan 3.000, stok 1.000) → perlu 1.500, status `perlu`; tombol "Kenapa?" menampilkan alasan dari response, bukan teks karangan FE.

### M6. Hitung bahan & jadwal (fitur inti 2)
- **Sumber:** checklist MVP 6; `/hitung-produksi`; §3.1 bagian bawah
- **API:** isi `hitung.rules.js` → `calculateKebutuhanBahan` + jadwal yang melewati hari libur dan hari non-kerja dari `pengaturan`. Hapus `describe.skip`.
- **Web:** halaman Hitung produksi (`PlanRowsEditor` dengan "Isi ulang dari saran", `MaterialTable`, `ScheduleTimeline`, `CopyWaButton`). `SavePlanButton` **tidak** dibuat, karena masuk MS1.
- **Selesai bila:** mengubah `gilingKgPerHari` di Pengaturan mengubah hasil hitung tanpa redeploy.

### M7. Laporan
- **Sumber:** checklist MVP 7; `/laporan/ringkasan`, `/laporan/pola-pemesan`
- **API:** modul `laporan`, hanya dua endpoint itu. `produk-teratas` dan `ritme-produksi` masuk MS1.
- **Web:** halaman Laporan: `RangeFilter`, `JenisToggle`, `MonthlyBarChart`, `OrderGapDots`, `ConcentrationCard`. Sachet dan kiloan tidak pernah dijumlahkan.
- **Selesai bila:** filter tanggal dan jenis mengubah angka; total bulanan cocok dengan `ds/output/sintetis/bulanan_per_racikan.csv`.

### M8. Tanya AI
- **Sumber:** checklist MVP 8; `/ai/tanya`; §3.2 K10, K12
- **API:** modul `ai`: `mlClient.classifyQuestion` → `askQuestion`, simpan **setiap** percakapan ke `ai_riwayat` termasuk yang gagal, rate limit 20/menit.
- **Web:** panel `tanya-ai` di `AppShell` (`ChatPanel`, `SuggestedQuestions`, `AiBadge`, `AiErrorCard` dengan "Coba lagi").
- **Selesai bila:** `ML_MOCK_SKENARIO=kuota-habis` dan `lambat` menghasilkan kartu error yang benar, dan angka di halaman lain tetap tampil.

### M9. Cara mencoba, deploy, uji bersama
- **Sumber:** checklist MVP 9
- **Web:** halaman `cara` diisi dari `pageCara()` mockup.
- **E2E:** satu tes Playwright untuk alur MVP: masuk → unggah → refresh perkiraan → hitung rak → Beranda menampilkan saran → Hitung → Tanya AI.
- **Selesai bila:** deploy publik bisa dibuka di HP, login demo jalan, dan reset demo terjadwal.

## Urutan dan ketergantungan

```
M1 ─┬─ M2 ── M3 ─┐
    └─ M4 ───────┴─ M5 ── M6
M7 (butuh M2)      M8 (bebas)      M9 (terakhir)
```

Dua orang/agen bisa jalan paralel: jalur A `M1 → M2 → M3 → M7`, jalur B `M4 → M8`. Lalu `M5 → M6 → M9` dikerjakan bergantian.

## Di luar MVP (jangan dikerjakan)

Pesanan (catat/koreksi/kirim/bayar), Produksi, Catatan perubahan, `GET /ai/riwayat`, Laporan produk teratas & ritme produksi, RAG, ongkir/resi, bot Telegram, multi-user. Semua ini ada di `rencana-teknis.md` §8 MS1–MS3 dan akan dibuat spec terpisah setelah MVP selesai.
